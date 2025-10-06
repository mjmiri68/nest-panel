// Demo script to test the Auth API
// Make sure the server is running on http://localhost:3000

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function demoAuthFlow() {
  try {
    console.log('🚀 Starting Auth API Demo...\n');

    // 1. Register a new user
    console.log('1. Registering a new user...');
    const registerResponse = await axios.post(`${BASE_URL}/auth/register`, {
      email: 'demo@example.com',
      password: 'password123'
    });
    console.log('✅ Registration successful:', registerResponse.data.message);

    // 2. Note: In a real application, you would receive the verification code via email
    // For demo purposes, we'll simulate this
    console.log('\n2. Email verification code would be sent to demo@example.com');
    console.log('   In a real app, check your email for the 6-digit code');
    
    // 3. Verify email (this will fail in demo since we don't have the real code)
    console.log('\n3. Attempting email verification...');
    try {
      const verifyResponse = await axios.post(`${BASE_URL}/auth/verify-email`, {
        email: 'demo@example.com',
        code: '123456' // This will fail
      });
      console.log('✅ Email verified:', verifyResponse.data);
    } catch (error) {
      console.log('❌ Email verification failed (expected):', error.response.data.message);
    }

    // 4. Try to login (will fail because user is not verified)
    console.log('\n4. Attempting login (should fail - user not verified)...');
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'demo@example.com',
        password: 'password123'
      });
      console.log('✅ Login successful:', loginResponse.data);
    } catch (error) {
      console.log('❌ Login failed (expected):', error.response.data.message);
    }

    // 5. Forgot password
    console.log('\n5. Requesting password reset...');
    const forgotResponse = await axios.post(`${BASE_URL}/auth/forgot-password`, {
      email: 'demo@example.com'
    });
    console.log('✅ Password reset requested:', forgotResponse.data.message);

    // 6. Reset password (will fail without valid code)
    console.log('\n6. Attempting password reset...');
    try {
      const resetResponse = await axios.post(`${BASE_URL}/auth/reset-password`, {
        email: 'demo@example.com',
        code: '654321',
        newPassword: 'newpassword123'
      });
      console.log('✅ Password reset successful:', resetResponse.data);
    } catch (error) {
      console.log('❌ Password reset failed (expected):', error.response.data.message);
    }

    // 7. Test profile endpoint without authentication
    console.log('\n7. Testing protected endpoint without auth...');
    try {
      const profileResponse = await axios.get(`${BASE_URL}/auth/profile`);
      console.log('✅ Profile retrieved:', profileResponse.data);
    } catch (error) {
      console.log('❌ Profile access denied (expected):', error.response.status, 'Unauthorized');
    }

    console.log('\n🎉 Demo completed!');
    console.log('\n📚 Next steps:');
    console.log('   - Check the Swagger documentation at http://localhost:3000/api/docs');
    console.log('   - Set up email configuration to receive verification codes');
    console.log('   - Complete the email verification flow');
    console.log('   - Test the full authentication flow');

  } catch (error) {
    console.error('❌ Demo failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
}

// Check if axios is available
try {
  require('axios');
  demoAuthFlow();
} catch (error) {
  console.log('📦 Installing axios for demo...');
  console.log('Run: npm install axios');
  console.log('Then run: node demo.js');
}
