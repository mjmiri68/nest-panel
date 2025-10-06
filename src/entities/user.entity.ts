import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ApiProperty } from '@nestjs/swagger';

export enum UserStatus {
  INACTIVE = 'inactive',
  ACTIVE = 'active',
}

export enum VerificationType {
  EMAIL_VERIFICATION = 'email_verification',
  PASSWORD_RESET = 'password_reset',
}

@Entity('users')
export class User {
  @ApiProperty({ description: 'User ID' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'User email address' })
  @Column({ unique: true })
  email: string;

  @ApiProperty({ description: 'Hashed password' })
  @Column()
  password: string;

  @ApiProperty({ description: 'User status', enum: UserStatus })
  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.INACTIVE,
  })
  status: UserStatus;

  @ApiProperty({ description: 'Email verification code' })
  @Column({ type: 'varchar', nullable: true })
  verificationCode: string | null;

  @ApiProperty({ description: 'Password reset code' })
  @Column({ type: 'varchar', nullable: true })
  passwordResetCode: string | null;

  @ApiProperty({ description: 'Verification code expiry' })
  @Column({ type: 'timestamp', nullable: true })
  verificationCodeExpiry: Date | null;

  @ApiProperty({ description: 'Password reset code expiry' })
  @Column({ type: 'timestamp', nullable: true })
  passwordResetCodeExpiry: Date | null;

  @ApiProperty({ description: 'User creation date' })
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty({ description: 'User last update date' })
  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password && !this.password.startsWith('$2')) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }

  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  generateVerificationCode(): string {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.verificationCode = code;
    this.verificationCodeExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    return code;
  }

  generatePasswordResetCode(): string {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    this.passwordResetCode = code;
    this.passwordResetCodeExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    return code;
  }

  isVerificationCodeValid(code: string): boolean {
    return !!(
      this.verificationCode === code &&
      this.verificationCodeExpiry &&
      new Date() < this.verificationCodeExpiry
    );
  }

  isPasswordResetCodeValid(code: string): boolean {
    return !!(
      this.passwordResetCode === code &&
      this.passwordResetCodeExpiry &&
      new Date() < this.passwordResetCodeExpiry
    );
  }
}
