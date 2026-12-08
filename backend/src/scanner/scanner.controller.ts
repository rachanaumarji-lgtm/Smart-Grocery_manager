import { RecordPriceDto } from './dto/record-price.dto';
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ScannerService } from './scanner.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ImportReceiptDto } from './dto/import-receipt.dto';

type AuthenticatedRequest = {
  user: { id: string };
};

@Controller()
@UseGuards(JwtAuthGuard)
export class ScannerController {
  constructor(
    private readonly scanner: ScannerService,
  ) {}

  @Get('scanner/health')
  health() {
    return this.scanner.health();
  }

  @Post('households/:id/receipts/scan')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
    }),
  )
  scanReceipt(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.scanner.scanReceipt(
      id,
      req.user.id,
      file,
    );
  }

  @Get('households/:id/barcode/:code')
  barcode(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('code') code: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.scanner.lookupBarcode(
      id,
      req.user.id,
      code,
    );
  }

  @Post('households/:id/receipts/import')
  importReceipt(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: ImportReceiptDto,
  ) {
    return this.scanner.importReceipt(
      id,
      req.user.id,
      dto,
    );
  }
  @Post('households/:id/items/:itemId/prices')
recordPrice(
  @Param('id', ParseUUIDPipe) id: string,
  @Param('itemId', ParseUUIDPipe) itemId: string,
  @Request() req: AuthenticatedRequest,
  @Body() dto: RecordPriceDto,
) {
  return this.scanner.recordPrice(
    id,
    req.user.id,
    itemId,
    dto,
  );
}

  @Get('households/:id/items/:itemId/prices')
  getPrices(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.scanner.getPrices(
      id,
      req.user.id,
      itemId,
    );
  }
}
