import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import Contact from '../models/Contact.js';
import { startSuperTest } from './setup.js';

let mongod;
let request;
let authToken;
let userId;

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
  await Contact.deleteMany({});
});

async function createTestUser() {
  const user = await User.create({
    name: 'Test User',
    email: 'test@example.com',
    phone: '+919876543210',
    password: 'hashedpassword',
  });
  userId = user._id.toString();

  // Generate token
  authToken = jwt.sign({ userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
}

describe('Contacts API', () => {
  beforeEach(async () => {
    await createTestUser();
  });

  describe('POST /api/contacts', () => {
    it('creates a new contact', async () => {
      const response = await request
        .post('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Emergency Contact',
          phone: '+919876543211',
          email: 'contact@example.com',
          relationship: 'Family',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Emergency Contact');
      expect(response.body.data.phone).toBe('+919876543211');
      expect(response.body.data.userId).toBe(userId);
    });

    it('rejects contact without name', async () => {
      const response = await request
        .post('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          phone: '+919876543211',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('rejects contact without phone', async () => {
      const response = await request
        .post('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Emergency Contact',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('rejects unauthorized request', async () => {
      await request
        .post('/api/contacts')
        .send({ name: 'Test', phone: '+919876543211' })
        .expect(401);
    });
  });

  describe('GET /api/contacts', () => {
    it('returns empty array when no contacts', async () => {
      const response = await request
        .get('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
    });

    it('returns all contacts for user', async () => {
      await Contact.create([
        { userId, name: 'Contact 1', phone: '+919876543211' },
        { userId, name: 'Contact 2', phone: '+919876543212' },
      ]);

      const response = await request
        .get('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
    });

    it('does not return other users contacts', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        phone: '+919876543220',
        password: 'hashedpassword',
      });

      await Contact.create({ userId: otherUser._id, name: 'Other Contact', phone: '+919876543213' });

      const response = await request
        .get('/api/contacts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(0);
    });
  });

  describe('GET /api/contacts/:id', () => {
    it('returns specific contact', async () => {
      const contact = await Contact.create({ userId, name: 'Contact 1', phone: '+919876543211' });

      const response = await request
        .get(`/api/contacts/${contact._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Contact 1');
    });

    it('returns 404 for non-existent contact', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request
        .get(`/api/contacts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('returns 404 for other users contact', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        phone: '+919876543220',
        password: 'hashedpassword',
      });
      const contact = await Contact.create({ userId: otherUser._id, name: 'Other Contact', phone: '+919876543213' });

      await request
        .get(`/api/contacts/${contact._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('PATCH /api/contacts/:id', () => {
    it('updates contact successfully', async () => {
      const contact = await Contact.create({ userId, name: 'Contact 1', phone: '+919876543211' });

      const response = await request
        .patch(`/api/contacts/${contact._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated Contact', relationship: 'Friend' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Contact');
      expect(response.body.data.relationship).toBe('Friend');
    });

    it('returns 404 for non-existent contact', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request
        .patch(`/api/contacts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated' })
        .expect(404);
    });
  });

  describe('DELETE /api/contacts/:id', () => {
    it('deletes contact successfully', async () => {
      const contact = await Contact.create({ userId, name: 'Contact 1', phone: '+919876543211' });

      const response = await request
        .delete(`/api/contacts/${contact._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Contact deleted');

      const deleted = await Contact.findById(contact._id);
      expect(deleted).toBeNull();
    });

    it('returns 404 for non-existent contact', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request
        .delete(`/api/contacts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});