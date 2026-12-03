// Load Testing Script for Women Safety Alert System
// Run with: k6 run scripts/load-test.js
// Or: npx k6 run scripts/load-test.js

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // Ramp up to 10 users
    { duration: '1m', target: 50 },    // Stay at 50 users
    { duration: '30s', target: 100 },  // Spike to 100 users
    { duration: '1m', target: 50 },    // Back to 50
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],  // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'],    // Error rate under 1%
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:5000/api';
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const sosDuration = new Trend('sos_duration');

let authTokens = [];
let alertIds = [];

export function setup() {
  // Register and login multiple users for concurrent testing
  const users = [];
  for (let i = 0; i < 20; i++) {
    users.push({
      email: `loadtest${i}@test.com`,
      password: 'LoadTest123!',
      name: `Load Test User ${i}`,
      phone: `+9198765432${String(i).padStart(2, '0')}`,
    });
  }

  return { users };
}

export default function ({ users }) {
  const user = users[Math.floor(Math.random() * users.length)];

  // Register if needed (idempotent-ish)
  let registerRes = http.post(`${BASE_URL}/auth/register`, JSON.stringify(user), {
    headers: { 'Content-Type': 'application/json' },
  });

  // Login
  const loginStart = new Date();
  let loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email: user.email,
    password: user.password,
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
  loginDuration.add(new Date() - loginStart);

  check(loginRes, {
    'login status 200': (r) => r.status === 200,
    'login has token': (r) => r.json('data.token') !== undefined,
  }) || errorRate.add(1);

  if (loginRes.status !== 200) return;

  const token = loginRes.json('data.token');

  // Add a contact
  http.post(`${BASE_URL}/contacts`, JSON.stringify({
    name: `Contact ${Math.random()}`,
    phone: `+91987654321${Math.floor(Math.random() * 10)}`,
    email: `contact${Math.random()}@test.com`,
    relationship: 'Family',
  }), {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  });

  // Trigger SOS
  const sosStart = new Date();
  const sosRes = http.post(`${BASE_URL}/alerts`, JSON.stringify({
    latitude: 12.9716 + Math.random() * 0.1,
    longitude: 77.5946 + Math.random() * 0.1,
    accuracy: 10,
  }), {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  });
  sosDuration.add(new Date() - sosStart);

  check(sosRes, {
    'SOS status 201': (r) => r.status === 201,
    'SOS has alertId': (r) => r.json('data.alertId') !== undefined,
  }) || errorRate.add(1);

  if (sosRes.status === 201) {
    const alertId = sosRes.json('data.alertId');

    // Send location updates
    for (let i = 0; i < 3; i++) {
      http.post(`${BASE_URL}/alerts/${alertId}/location`, JSON.stringify({
        latitude: 12.9716 + Math.random() * 0.1,
        longitude: 77.5946 + Math.random() * 0.1,
        accuracy: 10,
      }), {
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      });
      sleep(1);
    }

    // Resolve alert
    http.patch(`${BASE_URL}/alerts/${alertId}/resolve`, null, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
  }

  // Get alerts history
  http.get(`${BASE_URL}/alerts`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  // Get contacts
  http.get(`${BASE_URL}/contacts`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  sleep(Math.random() * 2 + 1);
}

export function teardown() {
  console.log('Load test completed');
}