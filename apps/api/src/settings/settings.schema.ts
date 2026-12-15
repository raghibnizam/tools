import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SettingsDocument = HydratedDocument<Settings>;

export class PageEntry {
  @Prop({ required: true })
  path!: string;

  @Prop({ required: true })
  label!: string;

  @Prop({ default: true })
  enabled!: boolean;

  @Prop({ type: [Object], default: [] })
  tabs?: { key: string; label: string; enabled: boolean }[];
}

@Schema({ timestamps: true })
export class Settings {
  @Prop({ unique: true, default: 'global' })
  key!: string;

  @Prop({ default: true })
  loginEnabled!: boolean;

  @Prop({ default: true })
  premiumEnabled!: boolean;

  @Prop({ default: true })
  adsEnabled!: boolean;

  @Prop({ default: 5 })
  guestDailyLimit!: number;

  @Prop({ default: 1 })
  guestBatchMax!: number;

  @Prop({ default: 999999 })
  loggedInDailyLimit!: number;

  @Prop({ default: 10 })
  loggedInBatchMax!: number;

  @Prop({ default: 10 })
  loginOffBatchMax!: number;

  @Prop({ type: [PageEntry], default: [] })
  pages!: PageEntry[];
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);