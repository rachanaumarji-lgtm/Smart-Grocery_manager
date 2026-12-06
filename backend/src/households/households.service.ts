
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { HouseholdRole, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { InviteMemberDto } from './dto/invite-member.dto';

@Injectable()
export class HouseholdsService {
  constructor(private readonly prisma: PrismaService) {}

  async requireMembership(
    householdId: string,
    userId: string,
    roles?: HouseholdRole[],
  ) {
    const membership = await this.prisma.householdMember.findUnique({
      where: {
        householdId_userId: {
          householdId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this household',
      );
    }

    if (roles && !roles.includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return membership;
  }

  async create(userId: string, dto: CreateHouseholdDto) {
    const name = dto.name.trim();

    if (name.length < 2) {
      throw new BadRequestException('Invalid household name');
    }

    return this.prisma.household.create({
      data: {
        name,
        ownerId: userId,
        members: {
          create: {
            userId,
            role: HouseholdRole.OWNER,
          },
        },
      },
      include: {
        members: true,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.household.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          where: { userId },
          select: {
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(householdId: string, userId: string) {
    await this.requireMembership(householdId, userId);

    return this.prisma.household.findUniqueOrThrow({
      where: { id: householdId },
    });
  }

  async invite(
    householdId: string,
    userId: string,
    dto: InviteMemberDto,
  ) {
    const inviter = await this.requireMembership(
      householdId,
      userId,
      [HouseholdRole.OWNER, HouseholdRole.ADMIN],
    );

    const role = dto.role ?? HouseholdRole.MEMBER;

    if (
      role === HouseholdRole.ADMIN &&
      inviter.role !== HouseholdRole.OWNER
    ) {
      throw new ForbiddenException(
        'Only the owner can appoint administrators',
      );
    }

    const invitedUser = await this.prisma.user.findUnique({
      where: {
        email: dto.email.trim().toLowerCase(),
      },
    });

    if (!invitedUser) {
      throw new NotFoundException('User is not registered');
    }

    try {
      return await this.prisma.householdMember.create({
        data: {
          householdId,
          userId: invitedUser.id,
          role,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'User is already a household member',
        );
      }

      throw error;
    }
  }

  async getMembers(householdId: string, userId: string) {
    await this.requireMembership(householdId, userId);

    return this.prisma.householdMember.findMany({
      where: { householdId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'asc',
      },
    });
  }
}
