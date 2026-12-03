import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as api from '../api';

describe('API Service', () => {
  const mockFetch = vi.fn();
  global.fetch = mockFetch;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const mockResponse = (data, ok = true, status = 200) => ({
    ok,
    status,
    json: vi.fn().mockResolvedValue(data),
  });

  describe('registerUser', () => {
    it('registers user successfully', async () => {
      const userData = { name: 'Test', email: 'test@test.com', phone: '+919876543210', password: 'TestPass123!' };
      const responseData = { token: 'fake.jwt.token', user: { id: '123', name: 'Test', email: 'test@test.com' } };
      mockFetch.mockResolvedValue(mockResponse(responseData));

      const result = await api.registerUser(userData);

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      expect(result).toEqual(responseData);
    });

    it('throws error on registration failure', async () => {
      const userData = { name: 'Test', email: 'test@test.com', phone: '+919876543210', password: 'TestPass123!' };
      mockFetch.mockResolvedValue(mockResponse({ message: 'Email already registered' }, false, 409));

      await expect(api.registerUser(userData)).rejects.toThrow('Email already registered');
    });
  });

  describe('loginUser', () => {
    it('logs in user successfully', async () => {
      const credentials = { email: 'test@test.com', password: 'TestPass123!' };
      const responseData = { token: 'fake.jwt.token', user: { id: '123', name: 'Test', email: 'test@test.com' } };
      mockFetch.mockResolvedValue(mockResponse(responseData));

      const result = await api.loginUser(credentials);

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      expect(result).toEqual(responseData);
    });
  });

  describe('authenticated endpoints', () => {
    const mockToken = 'fake.jwt.token';
    const mockPayload = { userId: '1234567890' };

    beforeEach(() => {
      localStorage.setItem('token', mockToken);
      // Mock atob for JWT parsing
      vi.stubGlobal('atob', vi.fn(() => JSON.stringify(mockPayload)));
    });

    afterEach(() => {
      localStorage.clear();
      vi.unstubAllGlobals();
    });

    it('includes Authorization header for authenticated requests', async () => {
      mockFetch.mockResolvedValue(mockResponse({ data: [] }));

      await api.getContacts();

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/contacts', {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mockToken}`,
        },
      });
    });

    it('clears token on 401 response', async () => {
      mockFetch.mockResolvedValue(mockResponse({ message: 'Unauthorized' }, false, 401));
      const dispatchEventSpy = vi.spyOn(window, 'dispatchEvent');

      await expect(api.getContacts()).rejects.toThrow('Unauthorized');
      expect(localStorage.getItem('token')).toBeNull();
      expect(dispatchEventSpy).toHaveBeenCalled();
    });

    it('getContacts calls correct endpoint', async () => {
      const responseData = { data: [{ _id: '1', name: 'Contact 1', phone: '+919876543210' }] };
      mockFetch.mockResolvedValue(mockResponse(responseData));

      const result = await api.getContacts();

      expect(result).toEqual(responseData);
    });

    it('addContact calls correct endpoint', async () => {
      const contactData = { name: 'New Contact', phone: '+919876543211' };
      const responseData = { _id: '2', ...contactData };
      mockFetch.mockResolvedValue(mockResponse(responseData));

      const result = await api.addContact(contactData);

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mockToken}`,
        },
        body: JSON.stringify(contactData),
      });
      expect(result).toEqual(responseData);
    });

    it('createSOSAlert calls correct endpoint with location', async () => {
      const location = { latitude: 12.9716, longitude: 77.5946, accuracy: 10 };
      const responseData = { data: { alertId: 'alert123' } };
      mockFetch.mockResolvedValue(mockResponse(responseData));

      const result = await api.createSOSAlert(location);

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mockToken}`,
        },
        body: JSON.stringify(location),
      });
      expect(result).toEqual(responseData);
    });

    it('cancelSOSAlert calls correct endpoint', async () => {
      mockFetch.mockResolvedValue(mockResponse({ success: true }));

      const result = await api.cancelSOSAlert('alert123');

      expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/alerts/alert123/cancel', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mockToken}`,
        },
      });
      expect(result).toEqual({ success: true });
    });
  });
});