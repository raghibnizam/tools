import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  async sendOtp(email: string, otp: string) {
    console.log(`\n===== OTP for ${email}: ${otp} =====\n`);
  }
}