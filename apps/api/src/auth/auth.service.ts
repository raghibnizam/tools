import { Injectable, BadRequestException, UnauthorizedException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { User, UserDocument } from '../users/user.schema';
import { MailService } from './mail.service';
import Redis from 'ioredis';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @Inject('REDIS_CLIENT') private redis: Redis,
    private mailService: MailService,
  ) {}

  private otpKey(email: string) {
    return `otp:${email}`;
  }

  async register(email: string, password: string) {
    const existing = await this.userModel.findOne({ email });
    if (existing && existing.isVerified) {
      throw new BadRequestException('Email already registered');
    }

    const hashed = await bcrypt.hash(password, 10);

    if (existing && !existing.isVerified) {
      existing.password = hashed;
      await existing.save();
    } else {
      await this.userModel.create({ email, password: hashed });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redis.set(this.otpKey(email), otp, 'EX', 300);
    await this.mailService.sendOtp(email, otp);

    return { message: 'OTP sent. Check console for now.' };
  }

  async verifyOtp(email: string, otp: string) {
    const stored = await this.redis.get(this.otpKey(email));
    if (!stored || stored !== otp) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    await this.redis.del(this.otpKey(email));
    const user = await this.userModel.findOneAndUpdate(
      { email },
      { isVerified: true },
      { new: true },
    );
    if (!user) throw new BadRequestException('User not found');
    return this.signToken(user);
  }

  async login(email: string, password: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    if (!user.isVerified) {
      throw new UnauthorizedException('Please verify OTP first');
    }
    return this.signToken(user);
  }

  private signToken(user: UserDocument) {
    const token = jwt.sign(
      { sub: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: '7d' },
    );
    return { token, user: { email: user.email, role: user.role, isPremium: user.isPremium } };
  }
}