# Women Safety Alert System - Complete Testing Guide

## 📋 Test Categories Implemented

### 1. Unit Tests (Frontend) - Vitest + React Testing Library
**Location:** `src/hooks/__tests__/`, `src/context/__tests__/`, `src/services/__tests__/`

| Test File | Coverage |
|-----------|----------|
| `useGeolocation.test.js` | 8 tests - success, errors (permission, timeout, unavailable, not supported), clearLocation |
| `AuthContext.test.jsx` | 8 tests - initial state, localStorage token, invalid token, login, logout, register, isAuthenticated |
| `api.test.js` | 12 tests - register, login, authenticated endpoints, 401 handling, contacts, SOS alert |

**Run:** `npx vitest run --config vitest.config.js`

### 2. Unit Tests (Backend) - Vitest + Supertest + MongoDB Memory Server
**Location:** `server/src/__tests__/`

| Test File | Coverage |
|-----------|----------|
| `auth.test.js` | 8 tests - register (success, duplicate, invalid email, missing fields, weak password), login (success, invalid email, wrong password, missing creds), GET /me (valid token, no token, invalid token), rate limiting |
| `contacts.test.js` | 12 tests - CRUD operations, ownership validation, unauthorized access |
| `alerts.test.js` | 16 tests - SOS creation, status transitions, location updates (Created, Processing, Sent, Failed), cancellation, resolution, notifications, rate limiting |

**Run:** `cd server && npx vitest run --config vitest.config.js`

### 3. Integration Tests
All backend API tests are integration tests - they test the full Express app with real MongoDB (in-memory).

### 4. E2E Tests - Playwright
**Location:** `e2e/`

| Test File | Coverage |
|-----------|----------|
| `auth.e2e.spec.js` | Registration, login, logout flows |
| `dashboard.e2e.spec.js` | SOS alert, location tracking, map display |
| `contacts.e2e.spec.js` | Contact CRUD |
| `alerts.e2e.spec.js` | Alert history, expand details, resolve/cancel |
| `profile.e2e.spec.js` | Profile edit, settings (password change, delete account) |

### 5. Security Tests
- Dependency audit: `npm audit`
- JWT validation tests
- Ownership validation tests
- Rate limiting tests
- CORS tests
- Input validation tests

### 6. Performance Tests
- Load testing script: `scripts/load-test.js` (using k6 or artillery)
- Database query benchmarks

---

## 🚀 Quick Start - Run All Tests

```bash
# Install all test dependencies
cd /home/k-kumaar/ai_projects/women-safety
npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom jsdom @vitest/coverage-v8
npm install -D supertest mongodb-memory-server
npm install -D playwright @playwright/test

# Install Playwright browsers
npx playwright install chromium

# Run Frontend Unit Tests
npx vitest run --config vitest.config.js

# Run Backend Unit Tests
cd server && npx vitest run --config vitest.config.js

# Run E2E Tests
npx playwright test

# Run Security Audit
npm audit

# Generate Coverage Report
npx vitest run --coverage
```

---

## 📊 Test Coverage Targets

| Category | Target |
|----------|--------|
| Frontend Unit Tests | > 80% |
| Backend Unit Tests | > 85% |
| Integration (API) | > 90% |
| Critical User Flows (E2E) | 100% |

---

## 🐛 Common Test Issues & Fixes

| Issue | Fix |
|-------|-----|
| `localStorage` getter error | Use `Object.defineProperty` in setup.js (already fixed) |
| MongoDB connection timeout | Increase `testTimeout` in vitest.config.js |
| Port conflicts | Use different ports for test servers |
| JWT verification fails | Use same JWT_SECRET in tests and app |

---

## 📝 Test Commands Summary

```bash
# Development
npm run test              # Frontend unit tests
npm run test:watch        # Watch mode
npm run test:coverage     # With coverage
cd server && npm run test # Backend tests

# CI/CD Pipeline
npm run test:ci           # All tests + coverage
npx playwright test       # E2E
npm audit                 # Security
```

---

## ✅ Pre-Deployment Checklist

- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] All E2E tests pass
- [ ] Coverage > 80%
- [ ] No high/critical security vulnerabilities
- [ ] Performance benchmarks met
- [ ] Cross-browser E2E tests pass
- [ ] Mobile viewport tests pass