import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { ApiProperty } from '@nestjs/swagger';

export class EmailVerificationDto {
  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Verification code' })
  code: string;

  @ApiProperty({ description: 'User name' })
  name?: string;
}

export class PasswordResetDto {
  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Password reset code' })
  code: string;

  @ApiProperty({ description: 'User name' })
  name?: string;
}

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: false, // true for 465, false for other ports
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });
  }

  async sendVerificationEmail(data: EmailVerificationDto): Promise<void> {
    const mailOptions = {
      from: this.configService.get('SMTP_USER'),
      to: data.email,
      subject: 'Email Verification - MiriPanel',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Email Verification</h2>
          <p>Hello${data.name ? ` ${data.name}` : ''},</p>
          <p>Thank you for registering with our application. Please use the following verification code to activate your account:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #007bff; margin: 0; font-size: 32px; letter-spacing: 5px;">${data.code}</h1>
          </div>
          <p>This code will expire in 15 minutes.</p>
          <p>If you didn't request this verification, please ignore this email.</p>
          <p>Best regards,<br>MiriPanel</p>
        </div>
      `,
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendPasswordResetEmail(data: PasswordResetDto): Promise<void> {
    const mailOptions = {
      from: this.configService.get('SMTP_USER'),
      to: data.email,
      subject: 'Password Reset - MiriPanel',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password Reset</h2>
          <p>Hello${data.name ? ` ${data.name}` : ''},</p>
          <p>You have requested to reset your password. Please use the following code to reset your password:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #007bff; margin: 0; font-size: 32px; letter-spacing: 5px;">${data.code}</h1>
          </div>
          <p>This code will expire in 15 minutes.</p>
          <p>If you didn't request this password reset, please ignore this email and your password will remain unchanged.</p>
          <p>Best regards,<br>MiriPanel</p>
        </div>
      `,
    };

    await this.transporter.sendMail(mailOptions);
  }
}
