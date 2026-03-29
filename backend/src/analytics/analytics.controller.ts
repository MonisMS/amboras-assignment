import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';
import { DateRangeDto } from './dto/date-range.dto';

@Controller('analytics')
@UseGuards(JwtAuthGuard) // Every route in this controller requires a valid JWT
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  getOverview(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.getOverview(user.storeId);
  }

  @Get('top-products')
  getTopProducts(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DateRangeDto,
  ) {
    return this.analyticsService.getTopProducts(
      user.storeId,
      query.from,
      query.to,
    );
  }

  @Get('recent-activity')
  getRecentActivity(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.getRecentActivity(user.storeId);
  }

  @Get('revenue-trend')
  getRevenueTrend(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.getRevenueTrend(user.storeId);
  }
}
