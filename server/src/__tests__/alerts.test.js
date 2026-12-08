import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import Alert from '../models/Alert.js';
import Contact from '../models/Contact.js';
import Notification from '../models/Notification.js';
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
  await Alert.deleteMany({});
  await Contact.deleteMany({});
  await Notification.deleteMany({});
});

async function createTestUser() {
  const user = await User.create({
    name: 'Test User',
    email: 'test@example.com',
    phone: '+919876543210',
    password: 'hashedpassword',
  });
  userId = user._id.toString();

  authToken = jwt.sign({ userId }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
}

describe('Alerts API', () => {
  beforeEach(async () => {
    await createTestUser();
  });

  describe('POST /api/alerts (Create SOS)', () => {
    it('creates SOS alert with valid location', async () => {
      const response = await request
        .post('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9716, longitude: 77.5946, accuracy: 10 })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.alertId).toBeDefined();
      expect(response.body.message).toContain('SOS alert created');
    });

    it('rejects alert without location', async () => {
      const response = await request
        .post('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('sets alert status to Created then Processing', async () => {
      const response = await request
        .post('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9716, longitude: 77.5946, accuracy: 10 })
        .expect(201);

      const alert = await Alert.findById(response.body.data.alertId);
      expect(['Created', 'Processing', 'Sent']).toContain(alert.status);
    });
  });

  describe('GET /api/alerts', () => {
    it('returns empty array when no alerts', async () => {
      const response = await request
        .get('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
    });

    it('returns user alerts sorted by triggeredAt desc', async () => {
      await Alert.create([
        { userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Sent', triggeredAt: new Date('2024-01-01') },
        { userId, latitude: 12.9717, longitude: 77.5947, accuracy: 15, status: 'Resolved', triggeredAt: new Date('2024-01-02') },
      ]);

      const response = await request
        .get('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(2);
      expect(new Date(response.body.data[0].triggeredAt) >= new Date(response.body.data[1].triggeredAt)).toBe(true);
    });

    it('does not return other users alerts', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        phone: '+919876543220',
        password: 'hashedpassword',
      });
      await Alert.create({ userId: otherUser._id, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Sent' });

      const response = await request
        .get('/api/alerts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(0);
    });
  });

  describe('GET /api/alerts/:id', () => {
    it('returns specific alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Sent' });

      const response = await request
        .get(`/api/alerts/${alert._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data._id).toBe(alert._id.toString());
    });

    it('returns 404 for non-existent alert', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request
        .get(`/api/alerts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('PATCH /api/alerts/:id/cancel', () => {
    it('cancels active alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Processing' });

      const response = await request
        .patch(`/api/alerts/${alert._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('Cancelled');
      expect(response.body.data.cancelledAt).toBeDefined();
    });

    it('cannot cancel already resolved alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Resolved' });

      await request
        .patch(`/api/alerts/${alert._id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('PATCH /api/alerts/:id/resolve', () => {
    it('resolves active alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Sent' });

      const response = await request
        .patch(`/api/alerts/${alert._id}/resolve`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('Resolved');
      expect(response.body.data.resolvedAt).toBeDefined();
    });

    it('resolves cancelled alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Cancelled' });

      const response = await request
        .patch(`/api/alerts/${alert._id}/resolve`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.status).toBe('Resolved');
    });
  });

  describe('POST /api/alerts/:id/location (Location Updates)', () => {
    it('adds location update to active alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Processing' });

      const response = await request
        .post(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9720, longitude: 77.5950, accuracy: 8 })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.alertId).toBe(alert._id.toString());
      expect(response.body.data.latitude).toBe(12.9720);
    });

    it('allows location updates for Created status alerts', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Created' });

      const response = await request
        .post(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9720, longitude: 77.5950, accuracy: 8 })
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it('allows location updates for Failed status alerts', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Failed' });

      const response = await request
        .post(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9720, longitude: 77.5950, accuracy: 8 })
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it('rejects location update for resolved alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Resolved' });

      await request
        .post(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9720, longitude: 77.5950, accuracy: 8 })
        .expect(404);
    });

    it('rejects location update for other users alert', async () => {
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        phone: '+919876543220',
        password: 'hashedpassword',
      });
      const alert = await Alert.create({ userId: otherUser._id, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Processing' });

      await request
        .post(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ latitude: 12.9720, longitude: 77.5950, accuracy: 8 })
        .expect(404);
    });
  });

  describe('GET /api/alerts/:id/location (Location History)', () => {
    it('returns location history for alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Processing' });

      await mongoose.connection.db.collection('locationupdates').insertMany([
        { alertId: alert._id, latitude: 12.9716, longitude: 77.5946, accuracy: 10, recordedAt: new Date('2024-01-01T10:00:00Z') },
        { alertId: alert._id, latitude: 12.9720, longitude: 77.5950, accuracy: 8, recordedAt: new Date('2024-01-01T10:00:30Z') },
      ]);

      const response = await request
        .get(`/api/alerts/${alert._id}/location`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
    });
  });

  describe('GET /api/alerts/:id/notifications', () => {
    it('returns notifications for alert', async () => {
      const alert = await Alert.create({ userId, latitude: 12.9716, longitude: 77.5946, accuracy: 10, status: 'Sent' });
      const contact = await Contact.create({ userId, name: 'Contact', phone: '+919876543211' });

      await Notification.create({
        alertId: alert._id,
        contactId: contact._id,
        channel: 'sms',
        status: 'Sent',
        providerMessageId: 'msg123',
        sentAt: new Date(),
        recipientInfo: { phone: '+919876543211' },
      });

      const response = await request
        .get(`/api/alerts/${alert._id}/notifications`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].channel).toBe('sms');
    });
  });

  describe('Rate limiting', () => {
    it('enforces alert creation rate limit', async () => {
      const promises = Array(5).fill(null).map(() =>
        request.post('/api/alerts').set('Authorization', `Bearer ${authToken}`).send({ latitude: 12.9716, longitude: 77.5946, accuracy: 10 })
      );

      const responses = await Promise.all(promises);
      const rateLimited = responses.some(r => r.status === 429);
      expect(rateLimited).toBe(true);
    });
  });
});