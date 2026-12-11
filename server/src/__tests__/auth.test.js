import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import { startSuperTest } from './setup.js';

let mongod;
let request;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  request = startSuperTest(app);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
});

afterEach(async () => {
  await User.deleteMany({});
});

describe('Authentication API', () => {
  const testUser = {
    name: 'Test User',
    email: 'test@example.com',
    phone: '+919876543210',
    password: 'TestPass12345',
  };

  describe('POST /api/auth/register', () => {
    it('registers a new user successfully', async () => {
      const response = await request
        .post('/api/auth/register')
        .send(testUser)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Registration successful');
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.name).toBe(testUser.name);
    });

    it('rejects duplicate email registration', async () => {
      await User.create(testUser);

      const response = await request
        .post('/api/auth/register')
        .send(testUser)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Email already registered');
    });

    it('rejects invalid email format', async () => {
      const response = await request
        .post('/api/auth/register')
        .send({ ...testUser, email: 'invalid-email' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('rejects missing required fields', async () => {
      // eslint-disable-next-line no-unused-vars
      const { password, ...userWithoutPassword } = testUser;
      const response = await request
        .post('/api/auth/register')
        .send(userWithoutPassword)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('rejects weak passwords (less than 12 chars)', async () => {
      const response = await request
        .post('/api/auth/register')
        .send({ ...testUser, password: 'short' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.create(testUser);
    });

    it('logs in with valid credentials', async () => {
      const response = await request
        .post('/api/auth/login')
        .send({ email: testUser.email, password: testUser.password })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Login successful');
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(testUser.email);
    });

    it('rejects invalid email', async () => {
      const response = await request
        .post('/api/auth/login')
        .send({ email: 'nonexistent@example.com', password: testUser.password })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    it('rejects wrong password', async () => {
      const response = await request
        .post('/api/auth/login')
        .send({ email: testUser.email, password: 'WrongPassword123!' })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid email or password');
    });

    it('rejects missing credentials', async () => {
      await request
        .post('/api/auth/login')
        .send({ email: testUser.email })
        .expect(400);
    });
  });

  describe('GET /api/auth/me', () => {
    let authToken;

    beforeEach(async () => {
      const loginResponse = await request
        .post('/api/auth/login')
        .send({ email: testUser.email, password: testUser.password });
      authToken = loginResponse.body.data.token;
    });

    it('gets current user with valid token', async () => {
      const response = await request
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(testUser.email);
      expect(response.body.data.password).toBeUndefined();
    });

    it('rejects request without token', async () => {
      const response = await request
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('rejects invalid token', async () => {
      const response = await request
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Rate limiting', () => {
    it('enforces register rate limit', async () => {
      const promises = Array(6).fill(null).map(() =>
        request.post('/api/auth/register').send({ ...testUser, email: `test${Math.random()}@example.com` })
      );

      const responses = await Promise.all(promises);
      const rateLimited = responses.some(r => r.status === 429);
      expect(rateLimited).toBe(true);
    });
  });
});