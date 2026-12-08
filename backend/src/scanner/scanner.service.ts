
import type {} from 'multer';
import { RecordPriceDto } from './dto/record-price.dto';
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
  HttpException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Prisma,
  InventoryLotStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HouseholdsService } from '../households/households.service';
import { ImportReceiptDto } from './dto/import-receipt.dto';
import { ReceiptItemDto } from './dto/receipt-item.dto';
import { convertQuantity } from '../common/units';
import { parseDateOnly } from '../common/dates';

@Injectable()
export class ScannerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly households: HouseholdsService,
    private readonly config: ConfigService,
  ) {}

  private getBaseUrl() {
    if (
      this.config.get<string>('SCANNER_ENABLED') === 'false'
    ) {
      throw new ServiceUnavailableException(
        'Scanner service is disabled',
      );
    }

    return (
      this.config.get<string>('SCANNER_SERVICE_URL') ||
      'http://localhost:8000'
    ).replace(/\/+$/, '');
  }

  private async scannerRequest(
    path: string,
    options: RequestInit = {},
  ) {
    const baseUrl = this.getBaseUrl();

    const timeout = Number(
      this.config.get<string>('SCANNER_TIMEOUT_MS') ||
        10000,
    );

    try {
      const response = await fetch(
        `${baseUrl}${path}`,
        {
          ...options,
          signal: AbortSignal.timeout(timeout),
        },
      );

      if (response.status === 404) {
        throw new NotFoundException(
          'Barcode or scanner resource not found',
        );
      }

      if (
        [400, 413, 415, 422].includes(response.status)
      ) {
        throw new HttpException(
          'Scanner rejected the request',
          response.status,
        );
      }

      if (!response.ok) {
        throw new ServiceUnavailableException(
          'Scanner service returned an error',
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'Scanner service is unavailable',
      );
    }
  }

  async health() {
    return this.scannerRequest('/health');
  }

  async scanReceipt(
    householdId: string,
    userId: string,
    file: Express.Multer.File,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    if (!file || !file.size) {
      throw new BadRequestException(
        'Receipt image is required',
      );
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new HttpException(
        'Unsupported image type',
        415,
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new HttpException(
        'File exceeds 5 MB limit',
        413,
      );
    }

    const form = new FormData();

    const blob = new Blob(
      [new Uint8Array(file.buffer)],
      { type: file.mimetype },
    );

    form.append('file', blob, file.originalname);

    return this.scannerRequest('/ocr/receipt', {
      method: 'POST',
      body: form,
    });
  }

  async lookupBarcode(
    householdId: string,
    userId: string,
    code: string,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    if (!/^\d{8,14}$/.test(code)) {
      throw new BadRequestException(
        'Invalid barcode format',
      );
    }

    return this.scannerRequest(
      `/barcode/${encodeURIComponent(code)}`,
    );
  }

  private async resolveItem(
    tx: Prisma.TransactionClient,
    householdId: string,
    line: ReceiptItemDto,
  ) {
    const name = line.name.trim();
    const barcode = line.barcode?.trim() || null;

    if (name.length < 2) {
      throw new BadRequestException(
        'Invalid receipt item name',
      );
    }

    if (line.itemId) {
      const item = await tx.item.findFirst({
        where: {
          id: line.itemId,
          householdId,
        },
      });

      if (!item) {
        throw new NotFoundException(
          'Receipt item does not belong to household',
        );
      }

      if (barcode && item.barcode !== barcode) {
        throw new BadRequestException(
          'Barcode does not match selected item',
        );
      }

      return item;
    }

    if (barcode) {
      const item = await tx.item.findFirst({
        where: {
          householdId,
          barcode,
        },
      });

      if (item) return item;
    }

    const matches = await tx.item.findMany({
      where: {
        householdId,
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
    });

    if (matches.length > 1) {
      throw new ConflictException(
        `Multiple items named ${name}. Supply itemId.`,
      );
    }

    if (matches.length === 1) {
      const item = matches[0];

      if (
        barcode &&
        item.barcode &&
        item.barcode !== barcode
      ) {
        throw new ConflictException(
          'Existing item has a different barcode',
        );
      }

      if (barcode && !item.barcode) {
        return tx.item.update({
          where: { id: item.id },
          data: { barcode },
        });
      }

      return item;
    }

    return tx.item.create({
      data: {
        householdId,
        name,
        barcode,
        defaultUnit: line.unit,
        lowStockThreshold: 0,
      },
    });
  }

  async importReceipt(
    householdId: string,
    userId: string,
    dto: ImportReceiptDto,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    const purchaseDate = parseDateOnly(dto.purchaseDate);
    const currency = dto.currency ?? 'INR';
    const importKey = dto.importKey.trim();

    if (importKey.length < 8) {
      throw new BadRequestException(
        'Invalid import key',
      );
    }

    const totalAmount = dto.items.reduce(
      (total, line) =>
        total.plus(line.totalPrice),
      new Prisma.Decimal(0),
    );

    if (totalAmount.gt(9999999999.99)) {
      throw new BadRequestException(
        'Receipt total exceeds supported limit',
      );
    }

    if (
      dto.totalAmount !== undefined &&
      !totalAmount.eq(dto.totalAmount)
    ) {
      throw new BadRequestException(
        'Receipt total does not match item prices',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existing =
            await tx.receiptImport.findUnique({
              where: {
                householdId_importKey: {
                  householdId,
                  importKey,
                },
              },
            });

          if (existing) {
            throw new ConflictException(
              'Receipt has already been imported',
            );
          }

          const receipt = await tx.receiptImport.create({
            data: {
              householdId,
              importKey,
              storeName: dto.storeName,
              totalAmount,
              currency,
              purchaseDate,
            },
          });

          const importedItems: {
            itemId: string;
            name: string;
            lotId: string;
            priceHistoryId: string;
            quantity: number;
            unit: string;
            totalPrice: number;
          }[] = [];

          for (const line of dto.items) {
            const item = await this.resolveItem(
              tx,
              householdId,
              line,
            );

            convertQuantity(
              line.quantity,
              line.unit,
              item.defaultUnit,
            );

            const expiryDate = line.expiryDate
              ? parseDateOnly(line.expiryDate)
              : null;

            const lot = await tx.inventoryLot.create({
              data: {
                itemId: item.id,
                quantity: line.quantity,
                initialQuantity: line.quantity,
                unit: line.unit,
                purchaseDate,
                expiryDate,
                purchasePrice: line.totalPrice,
                status: InventoryLotStatus.AVAILABLE,
              },
            });

            const price =
              await tx.priceHistory.create({
                data: {
                  itemId: item.id,
                  price: line.totalPrice,
                  quantity: line.quantity,
                  unit: line.unit,
                  currency,
                  storeName: dto.storeName,
                  source: 'RECEIPT_IMPORT',
                  recordedAt: purchaseDate,
                },
              });

            importedItems.push({
              itemId: item.id,
              name: item.name,
              lotId: lot.id,
              priceHistoryId: price.id,
              quantity: line.quantity,
              unit: line.unit,
              totalPrice: line.totalPrice,
            });
          }

          return {
            success: true,
            receiptId: receipt.id,
            importKey,
            totalAmount: totalAmount.toNumber(),
            currency,
            lotsCreated: importedItems.length,
            priceEntriesCreated: importedItems.length,
            importedItems,
          };
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'Duplicate receipt or barcode conflict',
          );
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent import conflict. Please retry.',
          );
        }
      }

      throw error;
    }
  }
async recordPrice(
  householdId: string,
  userId: string,
  itemId: string,
  dto: RecordPriceDto,
) {
  await this.households.requireMembership(
    householdId,
    userId,
  );

  const item = await this.prisma.item.findFirst({
    where: {
      id: itemId,
      householdId,
    },
  });

  if (!item) {
    throw new NotFoundException('Item not found');
  }

  convertQuantity(
    dto.quantity,
    dto.unit,
    item.defaultUnit,
  );

  const record = await this.prisma.priceHistory.create({
    data: {
      itemId: item.id,
      price: dto.price,
      quantity: dto.quantity,
      unit: dto.unit,
      currency: dto.currency || 'INR',
      storeName: dto.storeName?.trim() || null,
      source: 'MANUAL',
      recordedAt: new Date(),
    },
  });

  return {
    success: true,
    message: 'Price recorded successfully',
    id: record.id,
    itemId: record.itemId,
    price: Number(record.price),
    quantity: Number(record.quantity),
    unit: record.unit,
    currency: record.currency,
    storeName: record.storeName,
    recordedAt: record.recordedAt,
  };
}
  async getPrices(
  householdId: string,
  userId: string,
  itemId: string,
) {
  await this.households.requireMembership(
    householdId,
    userId,
  );

  const item = await this.prisma.item.findFirst({
    where: {
      id: itemId,
      householdId,
    },
  });

  if (!item) {
    throw new NotFoundException('Item not found');
  }

  const records = await this.prisma.priceHistory.findMany({
    where: { itemId },
    orderBy: { recordedAt: 'desc' },
    take: 100,
  });

  const currency = records[0]?.currency || 'INR';

  const history = records.map((record) => {
    let unitPrice: number | null = null;

    try {
      const normalizedQuantity = Number(
        convertQuantity(
          Number(record.quantity),
          record.unit,
          item.defaultUnit,
        ),
      );

      if (normalizedQuantity > 0) {
        unitPrice =
          Math.round(
            (Number(record.price) / normalizedQuantity) * 100,
          ) / 100;
      }
    } catch {
      unitPrice = null;
    }

    return {
      id: record.id,
      price: Number(record.price),
      quantity: Number(record.quantity),
      unit: record.unit,
      unitPrice,
      currency: record.currency,
      storeName: record.storeName,
      source: record.source,
      recordedAt: record.recordedAt,
    };
  });

  const comparable = history.filter(
    (record) =>
      record.currency === currency &&
      record.unitPrice !== null,
  );

  const prices = comparable.map(
    (record) => record.unitPrice!,
  );

  return {
    itemId: item.id,
    itemName: item.name,
    comparisonUnit: item.defaultUnit,
    currency,
    history,
    summary: {
      count: prices.length,
      minimum: prices.length ? Math.min(...prices) : null,
      maximum: prices.length ? Math.max(...prices) : null,
      average: prices.length
        ? Math.round(
            (prices.reduce((a, b) => a + b, 0) /
              prices.length) *
              100,
          ) / 100
        : null,
      latest: prices[0] ?? null,
    },
  };
}
}