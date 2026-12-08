import { useState, useCallback } from "react";

export function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Pass { fresh: true } for emergencies so a cached (possibly minutes-old) fix is never used.
  const getPosition = useCallback((options = {}) => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const message = "Geolocation is not supported by this browser.";
        setError(message);
        reject(new Error(message));
        return;
      }

      setLoading(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          };
          setLocation(coords);
          setLoading(false);
          resolve(coords);
        },
        (error) => {
          setLoading(false);
          let errorMessage = "Unable to retrieve location.";

          switch (error.code) {
            case 1: // PERMISSION_DENIED
              errorMessage = "Location access denied. Please enable location services.";
              break;
            case 3: // TIMEOUT
              errorMessage = "Location request timed out.";
              break;
            case 2: // POSITION_UNAVAILABLE
              errorMessage = "Location information is not available.";
              break;
          }

          setError(errorMessage);
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: options.fresh ? 15000 : 10000,
          maximumAge: options.fresh ? 0 : 30 * 1000,
        }
      );
    });
  }, []);

  const clearLocation = useCallback(() => {
    setLocation(null);
    setError(null);
  }, []);

  return {
    location,
    error,
    loading,
    getPosition,
    clearLocation,
  };
}