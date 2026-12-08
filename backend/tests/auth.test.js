
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server.js';

let token;

const user = {
  name: 'Auth Test User',
  email: 'authtest@example.com',
  password: 'Test@12345'
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('Authentication API', () => {
  test('should register a new user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(user);

    expect(response.statusCode).toBe(201);
    expect(response.body.user.email).toBe(user.email);
    expect(response.body.token).toBeDefined();
    expect(response.body.defaultAccount.name).toBe('Cash');

    token = response.body.token;
  });

  test('should login an existing user', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: user.password
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(user.email);

    token = response.body.token;
  });

  test('should reject incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'WrongPassword123'
      });

    expect(response.statusCode).toBe(401);
  });

  test('should reject access without token', async () => {
    const response = await request(app)
      .get('/api/auth/me');

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('Authentication required');
  });

  test('should reject an invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.statusCode).toBe(401);
  });

  test('should return authenticated user details', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe(user.email);
  });
});
