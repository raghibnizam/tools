
import { SettingsService } from './settings.service';
import { Controller, Get, Header } from '@nestjs/common';
@Controller('settings')
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Get('public')
  @Header('Cache-Control', 'no-store')
  async publicSettings() {
    const s = await this.settingsService.getSettings();
    return {
      loginEnabled: s.loginEnabled,
      premiumEnabled: s.premiumEnabled,
      adsEnabled: s.adsEnabled,
      guestDailyLimit: s.guestDailyLimit,
      guestBatchMax: s.guestBatchMax,
      loggedInDailyLimit: s.loggedInDailyLimit,
      loggedInBatchMax: s.loggedInBatchMax,
      loginOffBatchMax: s.loginOffBatchMax,
      pages: s.pages,
    };
  }
}