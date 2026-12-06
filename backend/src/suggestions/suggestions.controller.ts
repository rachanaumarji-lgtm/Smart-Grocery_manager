
import {
  Controller,
  Get,
  Param,
  Query,
  Request,
  UseGuards,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
} from '@nestjs/common';
import { SuggestionsService } from './suggestions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

type AuthenticatedRequest = {
  user: { id: string };
};

@Controller('households/:id/suggestions')
@UseGuards(JwtAuthGuard)
export class SuggestionsController {
  constructor(
    private readonly suggestions: SuggestionsService,
  ) {}

  @Get()
  getSuggestions(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.suggestions.getSuggestions(
      id,
      req.user.id,
    );
  }

  @Get('low-stock')
  lowStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.suggestions.lowStock(id, req.user.id);
  }

  @Get('expiry')
  expiry(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Query(
      'days',
      new DefaultValuePipe(7),
      ParseIntPipe,
    )
    days: number,
  ) {
    if (days < 0 || days > 365) {
      throw new BadRequestException(
        'Days must be between 0 and 365',
      );
    }

    return this.suggestions.expiry(
      id,
      req.user.id,
      days,
    );
  }
}
