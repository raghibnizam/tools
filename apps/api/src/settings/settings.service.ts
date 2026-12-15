import { Inject, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Redis from 'ioredis';
import { Settings, SettingsDocument, PageEntry } from './settings.schema';

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(
    @InjectModel(Settings.name) private settingsModel: Model<SettingsDocument>,
    @Inject('REDIS_CLIENT') private redis: Redis,
  ) { }

  private cacheKey = 'settings:global';

  async onModuleInit() {
    // App start hote hi settings ensure karo
    await this.getSettings();
  }

  async getSettings(): Promise<SettingsDocument> {
    // Pehle Redis se
    const cached = await this.redis.get(this.cacheKey);
    if (cached) return JSON.parse(cached);

    // Redis mein nahi, DB se lo ya banao
    let settings = await this.settingsModel.findOne({ key: 'global' });
    if (!settings) {
      settings = await this.settingsModel.create({
        key: 'global',
        pages: this.defaultPages(),
      });
    } else {
      // Naye pages add karo jo database mein nahi hain
      const existingPaths = settings.pages.map((p) => p.path);
      const missing = this.defaultPages().filter(
        (p) => !existingPaths.includes(p.path),
      );
      if (missing.length > 0) {
        settings.pages.push(...missing);
        await settings.save();
      }
    }

    // Redis mein cache karo (1 ghante tak)
    await this.redis.set(this.cacheKey, JSON.stringify(settings), 'EX', 3600);
    return settings;
  }

  async update(patch: Partial<Settings>): Promise<SettingsDocument> {
    const settings = await this.settingsModel.findOneAndUpdate(
      { key: 'global' },
      { $set: patch },
      { returnDocument: 'after', upsert: true },
    );
    await this.redis.del(this.cacheKey); // cache clear
    await this.redis.del('settings:global');
    return this.getSettings();
  }

  async setPageEnabled(path: string, enabled: boolean) {
    const settings = await this.settingsModel.findOneAndUpdate(
      { key: 'global', 'pages.path': path },
      { $set: { 'pages.$.enabled': enabled } },
      { returnDocument: 'after' },
    );
     if (!settings) throw new Error('Page not found');
  await this.redis.del('settings:global');
  return settings;
  }

  async setTabEnabled(path: string, tabKey: string, enabled: boolean) {
  const settings = await this.settingsModel.findOne({ key: 'global' });
  if (!settings) throw new Error('Settings not found');
  const page = settings.pages.find((p) => p.path === path);
  if (!page || !page.tabs) throw new Error('Page or tabs not found');
  const tab = page.tabs.find((t) => t.key === tabKey);
  if (!tab) throw new Error('Tab not found');
  tab.enabled = enabled;
  settings.markModified('pages');
  await settings.save();
  await this.redis.del('settings:global');
  return settings;
}

  async isPageEnabled(path: string): Promise<boolean> {
    const settings = await this.getSettings();
    const page = settings.pages.find((p) => p.path === path);
    return page ? page.enabled : true;
  }

  private defaultPages(): PageEntry[] {
    return [
      { path: '/', label: 'Home', enabled: true },
      { path: '/tools/converter', label: 'Image Converter', enabled: true },
      { path: '/tools/compressor', label: 'Image Compressor', enabled: true },
      { path: '/auth', label: 'Login / Register', enabled: true },
      {
        path: '/tools/fancy-text',
        label: 'Fancy Text Generator',
        enabled: true,
        tabs: [
          { key: 'fancy', label: 'Fancy Text', enabled: true },
          { key: 'gaming', label: 'Gaming Names', enabled: true },
          { key: 'bio', label: 'Instagram Bio', enabled: true },
          { key: 'symbols', label: 'Symbols', enabled: true },
          { key: 'decorator', label: 'Text Decorator', enabled: true },
        ],
      },

      {
        path: '/tools/pdf-tools',
        label: 'PDF Tools',
        enabled: true,
        tabs: [
          { key: 'editor', label: 'PDF Editor', enabled: true },
          { key: 'merge', label: 'Merge PDF', enabled: true },
          { key: 'compress', label: 'Compress PDF', enabled: true },
          { key: 'split', label: 'Split PDF', enabled: true },
        ],
      },
      {
        path: '/tools/metadata',
        label: 'Metadata Tools',
        enabled: true,
        tabs: [
          { key: 'remove', label: 'Remove Metadata', enabled: true },
          { key: 'read', label: 'Read Metadata', enabled: true },
        ],
      },
      {
        path: '/tools/qr-tools',
        label: 'QR Tools',
        enabled: true,
        tabs: [
          { key: 'link', label: 'Link to QR', enabled: true },
          { key: 'reader', label: 'QR Reader', enabled: true },
          { key: 'upi', label: 'UPI QR', enabled: true },
        ],
      },
      {
        path: '/tools/image-edit',
        label: 'Image Resizer & Cropper',
        enabled: true,
        tabs: [
          { key: 'resize', label: 'Resize', enabled: true },
          { key: 'crop', label: 'Crop', enabled: true },
        ],
      },
    ];
  }
}