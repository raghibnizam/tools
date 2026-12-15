import {
  Controller,
  Get,
  Post,
  Req,
  Body,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { UsageService } from './usage.service';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard';
import { SettingsService } from '../settings/settings.service';

@Controller('usage')
@UseGuards(OptionalJwtGuard)
export class UsageController {
  constructor(
    private usageService: UsageService,
    private settingsService: SettingsService,
  ) {}

  @Get('status')
  async status(@Req() req: any) {
    const s = await this.settingsService.getSettings();
    const identity = req.user?.email || req.ip;
    const count = await this.usageService.getCount(identity);

    // Login off hai to sab guest
    const isLoggedIn = s.loginEnabled ? !!req.user : false;

    if (isLoggedIn) {
      return {
        isLoggedIn: true,
        used: count,
        remaining: 'unlimited',
        limit: s.loggedInDailyLimit,
        batchMax: s.loggedInBatchMax,
      };
    }

    // Guest (ya login off)
    const dailyLimit = s.guestDailyLimit;
    const batchMax = s.loginEnabled ? s.guestBatchMax : s.loginOffBatchMax;
    return {
      isLoggedIn: false,
      used: count,
      remaining: Math.max(0, dailyLimit - count),
      limit: dailyLimit,
      batchMax,
    };
  }

  @Post('check')
  async check(@Req() req: any, @Body() body: { count: number; tool?: string }) {
    const s = await this.settingsService.getSettings();
    const identity = req.user?.email || req.ip;
    const isLoggedIn = s.loginEnabled ? !!req.user : false;
    const batchMax = isLoggedIn ? s.loggedInBatchMax : s.loginOffBatchMax;

    if (body.count > batchMax) {
      throw new BadRequestException(`Max ${batchMax} images at a time`);
    }

    if (isLoggedIn) {
      await this.usageService.increment(identity, body.count);
      if (body.tool) {
        await this.usageService.recordUsage(req.user.sub, body.tool, body.count);
      }
      return {
        allowed: true,
        current: await this.usageService.getCount(identity),
        limit: s.loggedInDailyLimit,
      };
    }

    const dailyLimit = s.guestDailyLimit;
    const result = await this.usageService.checkAndIncrement(identity, dailyLimit, body.count);
    if (!result.allowed) {
      throw new BadRequestException(`Daily limit reached (${dailyLimit})`);
    }
    return result;
  }
}