# Auth App - NestJS Authentication System

A comprehensive authentication system built with NestJS, featuring user registration with email verification, JWT-based login, and password reset functionality.

## Features

- **User Registration**: Users can register with email and password
- **Email Verification**: Verification codes are sent to user's email for account activation
- **JWT Authentication**: Secure login with JSON Web Tokens
- **Password Reset**: Forgot password functionality with email verification codes
- **PostgreSQL Database**: Robust data storage with TypeORM
- **Swagger Documentation**: Interactive API documentation
- **Comprehensive Testing**: Unit and E2E tests with Jest

## Tech Stack

- **Framework**: NestJS
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with Passport
- **Email**: Nodemailer
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest
- **Security**: bcryptjs for password hashing

## Prerequisites

Before running this application, make sure you have the following installed:

- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL database

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd auth-app
   ```

2. **Install dependencies**
```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   DB_DATABASE=auth_app

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=24h

   # Email Configuration (using Gmail for example)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password

   # Application Configuration
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up PostgreSQL database**
   
   Create a PostgreSQL database:
   ```sql
   CREATE DATABASE auth_app;
   ```

5. **Run the application**
```bash
   # Development
   npm run start:dev

   # Production
   npm run start:prod
   ```

## API Endpoints

### Authentication Endpoints

#### 1. User Registration
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Registration successful. Please check your email for verification code."
}
```

#### 2. Email Verification
```http
POST /auth/verify-email
Content-Type: application/json

{
  "email": "user@example.com",
  "code": "123456"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "status": "active"
  }
}
```

#### 3. User Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "status": "active"
  }
}
```

#### 4. Forgot Password
```http
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "Password reset code sent to your email."
}
```

#### 5. Reset Password
```http
POST /auth/reset-password
Content-Type: application/json

{
  "email": "user@example.com",
  "code": "654321",
  "newPassword": "newpassword123"
}
```

**Response:**
```json
{
  "message": "Password reset successful."
}
```

#### 6. Get User Profile
```http
GET /auth/profile
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "id": "user-id",
  "email": "user@example.com",
  "status": "active"
}
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  password VARCHAR NOT NULL,
  status VARCHAR DEFAULT 'inactive',
  verification_code VARCHAR,
  password_reset_code VARCHAR,
  verification_code_expiry TIMESTAMP,
  password_reset_code_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## User Flow

### Registration Flow
1. User submits registration form with email and password
2. System creates user account with `inactive` status
3. Verification code is generated and sent via email
4. User enters verification code
5. Account is activated and JWT token is returned

### Login Flow
1. User submits email and password
2. System validates credentials and checks account status
3. If valid and active, JWT token is returned
4. Token can be used for authenticated requests

### Password Reset Flow
1. User requests password reset with email
2. Reset code is generated and sent via email
3. User enters reset code and new password
4. Password is updated and reset codes are cleared

## Email Configuration

The application uses Nodemailer for sending emails. Configure your SMTP settings in the `.env` file:

### Gmail Configuration
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

**Note**: For Gmail, you need to use an App Password instead of your regular password.

## Testing

### Running Tests
```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

### Test Structure
- **Unit Tests**: Test individual services and methods
- **E2E Tests**: Test complete API endpoints and workflows
- **Mock Data**: Tests use mocked email service to avoid sending real emails

## Swagger Documentation

Once the application is running, you can access the interactive API documentation at:
```
http://localhost:3000/api/docs
```

The Swagger UI provides:
- Complete API endpoint documentation
- Request/response schemas
- Interactive testing interface
- Authentication support

## Security Features

- **Password Hashing**: Uses bcryptjs with salt rounds
- **JWT Tokens**: Secure authentication with configurable expiration
- **Input Validation**: Comprehensive validation using class-validator
- **CORS**: Cross-origin resource sharing enabled
- **Rate Limiting**: Can be added for production use

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 5432 |
| `DB_USERNAME` | Database username | postgres |
| `DB_PASSWORD` | Database password | - |
| `DB_DATABASE` | Database name | auth_app |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | JWT expiration time | 24h |
| `SMTP_HOST` | SMTP server host | - |
| `SMTP_PORT` | SMTP server port | 587 |
| `SMTP_USER` | SMTP username | - |
| `SMTP_PASS` | SMTP password | - |
| `PORT` | Application port | 3000 |
| `NODE_ENV` | Environment | development |

## Production Considerations

1. **Environment Variables**: Use secure environment variables for production
2. **Database**: Use managed PostgreSQL service (AWS RDS, etc.)
3. **Email Service**: Use dedicated email service (SendGrid, AWS SES, etc.)
4. **SSL/TLS**: Enable HTTPS in production
5. **Rate Limiting**: Implement rate limiting for API endpoints
6. **Monitoring**: Add application monitoring and logging
7. **Backup**: Set up database backups
8. **Secrets Management**: Use proper secrets management system

## Error Handling

The application includes comprehensive error handling:

- **Validation Errors**: 400 Bad Request for invalid input
- **Authentication Errors**: 401 Unauthorized for invalid credentials
- **Authorization Errors**: 403 Forbidden for insufficient permissions
- **Not Found Errors**: 404 Not Found for missing resources
- **Conflict Errors**: 409 Conflict for duplicate resources
- **Server Errors**: 500 Internal Server Error for unexpected errors

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository or contact the development team.