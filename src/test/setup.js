import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock localStorage using defineProperty (jsdom has getter-only localStorage)
let _localStorageStore = {};
const localStorageMock = {
  getItem: vi.fn((key) => _localStorageStore[key] || null),
  setItem: vi.fn((key, value) => { _localStorageStore[key] = value; }),
  removeItem: vi.fn((key) => { delete _localStorageStore[key]; }),
  clear: vi.fn(() => { _localStorageStore = {}; }),
};

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true,
  configurable: true,
});

// Mock window.dispatchEvent
Object.defineProperty(global.window, 'dispatchEvent', {
  value: vi.fn(),
  writable: true,
  configurable: true,
});

// Mock navigator.geolocation
Object.defineProperty(global.navigator, 'geolocation', {
  value: { getCurrentPosition: vi.fn(), watchPosition: vi.fn() },
  writable: true,
  configurable: true,
});

// Mock atob
Object.defineProperty(global, 'atob', {
  value: vi.fn((str) => Buffer.from(str, 'base64').toString('binary')),
  writable: true,
  configurable: true,
});

// Suppress expected console errors
const originalConsoleError = console.error;
console.error = (...args) => {
  if (args[0]?.includes?.('Warning: ReactDOM.render is no longer supported')) return;
  originalConsoleError.apply(console, args);
};