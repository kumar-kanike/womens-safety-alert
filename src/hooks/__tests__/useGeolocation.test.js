import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGeolocation } from '../useGeolocation';

describe('useGeolocation', () => {
  const mockGetCurrentPosition = vi.fn();
  const originalNavigator = global.navigator;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('navigator', {
      ...originalNavigator,
      geolocation: {
        getCurrentPosition: mockGetCurrentPosition,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns initial state correctly', () => {
    const { result } = renderHook(() => useGeolocation());

    expect(result.current.location).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('gets position successfully', async () => {
    const mockPosition = {
      coords: {
        latitude: 12.9716,
        longitude: 77.5946,
        accuracy: 10,
      },
      timestamp: Date.now(),
    };

    mockGetCurrentPosition.mockImplementation((success) => {
      success(mockPosition);
    });

    const { result } = renderHook(() => useGeolocation());

    let position;
    await act(async () => {
      position = await result.current.getPosition();
    });

    expect(position).toEqual({
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy: 10,
      timestamp: mockPosition.timestamp,
    });
    expect(result.current.location).toEqual({
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy: 10,
      timestamp: mockPosition.timestamp,
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('handles permission denied error', async () => {
    const error = new Error('Permission denied');
    error.code = 1; // PERMISSION_DENIED

    mockGetCurrentPosition.mockImplementation((success, fail) => {
      fail(error);
    });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      try {
        await result.current.getPosition();
      } catch {
        // Expected to throw
      }
    });

    expect(result.current.error).toBe('Location access denied. Please enable location services.');
    expect(result.current.loading).toBe(false);
    expect(result.current.location).toBeNull();
  });

  it('handles timeout error', async () => {
    const error = new Error('Timeout');
    error.code = 3; // TIMEOUT

    mockGetCurrentPosition.mockImplementation((success, fail) => {
      fail(error);
    });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      try {
        await result.current.getPosition();
      } catch {
        // Expected to throw
      }
    });

    expect(result.current.error).toBe('Location request timed out.');
  });

  it('handles position unavailable error', async () => {
    const error = new Error('Unavailable');
    error.code = 2; // POSITION_UNAVAILABLE

    mockGetCurrentPosition.mockImplementation((success, fail) => {
      fail(error);
    });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      try {
        await result.current.getPosition();
      } catch {
        // Expected to throw
      }
    });

    expect(result.current.error).toBe('Location information is not available.');
  });

  it('handles geolocation not supported', async () => {
    vi.stubGlobal('navigator', { ...originalNavigator, geolocation: undefined });

    const { result } = renderHook(() => useGeolocation());

    await act(async () => {
      try {
        await result.current.getPosition();
      } catch {
        // Expected to throw
      }
    });

    expect(result.current.error).toBe('Geolocation is not supported by this browser.');
  });

  it('clears location and error', () => {
    const { result } = renderHook(() => useGeolocation());

    act(() => {
      result.current.clearLocation();
    });

    expect(result.current.location).toBeNull();
    expect(result.current.error).toBeNull();
  });
});