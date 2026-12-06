
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { HouseholdsService } from './households.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateHouseholdDto } from './dto/create-household.dto';
import { InviteMemberDto } from './dto/invite-member.dto';

type AuthenticatedRequest = {
  user: {
    id: string;
    name: string;
    email: string;
  };
};

@Controller('households')
@UseGuards(JwtAuthGuard)
export class HouseholdsController {
  constructor(
    private readonly householdsService: HouseholdsService,
  ) {}

  @Post()
  create(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateHouseholdDto,
  ) {
    return this.householdsService.create(req.user.id, dto);
  }

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    return this.householdsService.findAll(req.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.householdsService.findOne(id, req.user.id);
  }

  @Post(':id/invite')
  invite(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: InviteMemberDto,
  ) {
    return this.householdsService.invite(
      id,
      req.user.id,
      dto,
    );
  }

  @Get(':id/members')
  getMembers(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.householdsService.getMembers(
      id,
      req.user.id,
    );
  }
}
