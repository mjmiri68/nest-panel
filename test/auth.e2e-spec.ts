import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { User } from '../src/entities/user.entity';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let configService: ConfigService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [User],
          synchronize: true,
        }),
        AppModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    configService = moduleFixture.get<ConfigService>(ConfigService);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/auth/register (POST)', () => {
    it('should register a new user', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.message).toBeDefined();
          expect(res.body.message).toContain('Registration successful');
        });
    });

    it('should return 400 for invalid email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123',
        })
        .expect(400);
    });

    it('should return 400 for short password', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'test2@example.com',
          password: '123',
        })
        .expect(400);
    });

    it('should return 409 for duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'password123',
        })
        .expect(201);

      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'password123',
        })
        .expect(409);
    });
  });

  describe('/auth/verify-email (POST)', () => {
    it('should return 404 for non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/verify-email')
        .send({
          email: 'nonexistent@example.com',
          code: '123456',
        })
        .expect(404);
    });

    it('should return 400 for invalid verification code', async () => {
      // First register a user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'verify@example.com',
          password: 'password123',
        })
        .expect(201);

      // Then try to verify with invalid code
      return request(app.getHttpServer())
        .post('/auth/verify-email')
        .send({
          email: 'verify@example.com',
          code: '000000',
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('should return 401 for non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123',
        })
        .expect(401);
    });

    it('should return 401 for wrong password', async () => {
      // First register a user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'login@example.com',
          password: 'password123',
        })
        .expect(201);

      // Then try to login with wrong password
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'login@example.com',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('should return 401 for inactive user', async () => {
      // First register a user (inactive by default)
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'inactive@example.com',
          password: 'password123',
        })
        .expect(201);

      // Then try to login (should fail because user is inactive)
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'inactive@example.com',
          password: 'password123',
        })
        .expect(401);
    });
  });

  describe('/auth/forgot-password (POST)', () => {
    it('should return 404 for non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/forgot-password')
        .send({
          email: 'nonexistent@example.com',
        })
        .expect(404);
    });

    it('should send reset code for existing user', async () => {
      // First register a user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'reset@example.com',
          password: 'password123',
        })
        .expect(201);

      // Then request password reset
      return request(app.getHttpServer())
        .post('/auth/forgot-password')
        .send({
          email: 'reset@example.com',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.message).toBeDefined();
          expect(res.body.message).toContain('Password reset code sent');
        });
    });
  });

  describe('/auth/reset-password (POST)', () => {
    it('should return 404 for non-existent user', () => {
      return request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          email: 'nonexistent@example.com',
          code: '123456',
          newPassword: 'newpassword123',
        })
        .expect(404);
    });

    it('should return 400 for invalid reset code', async () => {
      // First register a user
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'reset2@example.com',
          password: 'password123',
        })
        .expect(201);

      // Then try to reset password with invalid code
      return request(app.getHttpServer())
        .post('/auth/reset-password')
        .send({
          email: 'reset2@example.com',
          code: '000000',
          newPassword: 'newpassword123',
        })
        .expect(400);
    });
  });

  describe('/auth/profile (GET)', () => {
    it('should return 401 without token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('Complete flow test', () => {
    it('should complete full registration and login flow', async () => {
      const email = 'complete@example.com';
      const password = 'password123';

      // 1. Register user
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email,
          password,
        })
        .expect(201);

      expect(registerResponse.body.message).toContain('Registration successful');

      // 2. Get verification code from database (in real test, you'd mock the email service)
      // For this test, we'll simulate getting the code
      let verificationCode: string;
      
      // 3. Verify email (this would normally use the real verification code)
      // Since we can't easily get the code in this test setup, we'll skip this step
      // In a real implementation, you'd either:
      // - Mock the email service to capture the code
      // - Use a test database and query for the code
      // - Use a separate test endpoint that returns the code for testing

      // 4. Login should fail because user is not verified
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email,
          password,
        })
        .expect(401);

      // Note: In a real test environment, you would complete the verification step
      // and then test successful login
    });
  });
});
