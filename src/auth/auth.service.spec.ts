import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { AuthService } from './auth.service';
import { EmailService } from '../services/email.service';
import { User, UserStatus } from '../entities/user.entity';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: Repository<User>;
  let emailService: EmailService;
  let jwtService: JwtService;

  const mockUserRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockEmailService = {
    sendVerificationEmail: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    emailService = module.get<EmailService>(EmailService);
    jwtService = module.get<JwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should register a new user successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: registerDto.email,
        password: registerDto.password,
        status: UserStatus.INACTIVE,
        generateVerificationCode: jest.fn().mockReturnValue('123456'),
        verificationCode: '123456',
        verificationCodeExpiry: new Date(),
      };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockReturnValue(mockUser);
      mockUserRepository.save.mockResolvedValue(mockUser);
      mockEmailService.sendVerificationEmail.mockResolvedValue(undefined);

      const result = await service.register(registerDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(mockUserRepository.create).toHaveBeenCalledWith({
        email: registerDto.email,
        password: registerDto.password,
        status: UserStatus.INACTIVE,
      });
      expect(mockUserRepository.save).toHaveBeenCalledWith(mockUser);
      expect(mockEmailService.sendVerificationEmail).toHaveBeenCalledWith({
        email: registerDto.email,
        code: '123456',
      });
      expect(result.message).toBe('Registration successful. Please check your email for verification code.');
    });

    it('should throw ConflictException if user already exists', async () => {
      const existingUser = {
        id: 'existing-user-id',
        email: registerDto.email,
        status: UserStatus.ACTIVE,
      };

      mockUserRepository.findOne.mockResolvedValue(existingUser);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
      expect(mockUserRepository.create).not.toHaveBeenCalled();
      expect(mockUserRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    const verifyEmailDto = {
      email: 'test@example.com',
      code: '123456',
    };

    it('should verify email successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: verifyEmailDto.email,
        status: UserStatus.INACTIVE,
        verificationCode: '123456',
        verificationCodeExpiry: new Date(Date.now() + 15 * 60 * 1000),
        isVerificationCodeValid: jest.fn().mockReturnValue(true),
      };

      const updatedUser = {
        ...mockUser,
        status: UserStatus.ACTIVE,
        verificationCode: null,
        verificationCodeExpiry: null,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserRepository.save.mockResolvedValue(updatedUser);
      mockJwtService.sign.mockReturnValue('jwt-token');

      const result = await service.verifyEmail(verifyEmailDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: verifyEmailDto.email },
      });
      expect(mockUser.isVerificationCodeValid).toHaveBeenCalledWith(verifyEmailDto.code);
      expect(mockUserRepository.save).toHaveBeenCalled();
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
      });
      expect(result.access_token).toBe('jwt-token');
      expect(result.user.email).toBe(verifyEmailDto.email);
    });

    it('should throw NotFoundException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.verifyEmail(verifyEmailDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if user is already verified', async () => {
      const mockUser = {
        id: 'user-id',
        email: verifyEmailDto.email,
        status: UserStatus.ACTIVE,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.verifyEmail(verifyEmailDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if verification code is invalid', async () => {
      const mockUser = {
        id: 'user-id',
        email: verifyEmailDto.email,
        status: UserStatus.INACTIVE,
        isVerificationCodeValid: jest.fn().mockReturnValue(false),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.verifyEmail(verifyEmailDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: loginDto.email,
        status: UserStatus.ACTIVE,
        validatePassword: jest.fn().mockResolvedValue(true),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockJwtService.sign.mockReturnValue('jwt-token');

      const result = await service.login(loginDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: loginDto.email },
      });
      expect(mockUser.validatePassword).toHaveBeenCalledWith(loginDto.password);
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
      });
      expect(result.access_token).toBe('jwt-token');
      expect(result.user.email).toBe(loginDto.email);
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const mockUser = {
        id: 'user-id',
        email: loginDto.email,
        status: UserStatus.ACTIVE,
        validatePassword: jest.fn().mockResolvedValue(false),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      const mockUser = {
        id: 'user-id',
        email: loginDto.email,
        status: UserStatus.INACTIVE,
        validatePassword: jest.fn().mockResolvedValue(true),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('forgotPassword', () => {
    const forgotPasswordDto = {
      email: 'test@example.com',
    };

    it('should send password reset email successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: forgotPasswordDto.email,
        generatePasswordResetCode: jest.fn().mockReturnValue('654321'),
        passwordResetCode: '654321',
        passwordResetCodeExpiry: new Date(),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserRepository.save.mockResolvedValue(mockUser);
      mockEmailService.sendPasswordResetEmail.mockResolvedValue(undefined);

      const result = await service.forgotPassword(forgotPasswordDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: forgotPasswordDto.email },
      });
      expect(mockUser.generatePasswordResetCode).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalledWith(mockUser);
      expect(mockEmailService.sendPasswordResetEmail).toHaveBeenCalledWith({
        email: forgotPasswordDto.email,
        code: '654321',
      });
      expect(result.message).toBe('Password reset code sent to your email.');
    });

    it('should throw NotFoundException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.forgotPassword(forgotPasswordDto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('resetPassword', () => {
    const resetPasswordDto = {
      email: 'test@example.com',
      code: '654321',
      newPassword: 'newpassword123',
    };

    it('should reset password successfully', async () => {
      const mockUser = {
        id: 'user-id',
        email: resetPasswordDto.email,
        password: 'old-password',
        passwordResetCode: '654321',
        passwordResetCodeExpiry: new Date(Date.now() + 15 * 60 * 1000),
        isPasswordResetCodeValid: jest.fn().mockReturnValue(true),
      };

      const updatedUser = {
        ...mockUser,
        password: resetPasswordDto.newPassword,
        passwordResetCode: null,
        passwordResetCodeExpiry: null,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserRepository.save.mockResolvedValue(updatedUser);

      const result = await service.resetPassword(resetPasswordDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: resetPasswordDto.email },
      });
      expect(mockUser.isPasswordResetCodeValid).toHaveBeenCalledWith(resetPasswordDto.code);
      expect(mockUserRepository.save).toHaveBeenCalled();
      expect(result.message).toBe('Password reset successful.');
    });

    it('should throw NotFoundException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if reset code is invalid', async () => {
      const mockUser = {
        id: 'user-id',
        email: resetPasswordDto.email,
        isPasswordResetCodeValid: jest.fn().mockReturnValue(false),
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getProfile', () => {
    const userId = 'user-id';

    it('should return user profile successfully', async () => {
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        status: UserStatus.ACTIVE,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.getProfile(userId);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(result).toEqual({
        id: userId,
        email: 'test@example.com',
        status: UserStatus.ACTIVE,
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.getProfile(userId)).rejects.toThrow(NotFoundException);
    });
  });
});
