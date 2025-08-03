// Location detection and geocoding service

interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

interface GeocodeResult {
  latitude: number;
  longitude: number;
  address: string;
}

// Get current location using browser geolocation API
export async function getCurrentLocation(): Promise<LocationData> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        
        try {
          // Try to get address from coordinates
          const address = await reverseGeocode(latitude, longitude);
          resolve({ latitude, longitude, address });
        } catch (error) {
          // Still return coordinates even if reverse geocoding fails
          resolve({ latitude, longitude });
        }
      },
      (error) => {
        let errorMessage = "Unable to get location";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location access denied by user";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out";
            break;
        }
        
        reject(new Error(errorMessage));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
}

// Convert address to coordinates using GoMaps Pro geocoding
export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  try {
    const apiKey = import.meta.env.VITE_GOMAPS_API_KEY;
    if (!apiKey) {
      throw new Error("GoMaps Pro API key not configured");
    }

    const encodedAddress = encodeURIComponent(address);
    const response = await fetch(
      `https://maps.gomaps.pro/maps/api/geocode/json?address=${encodedAddress}&key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error("Geocoding request failed");
    }

    const data = await response.json();

    if (data.status !== "OK" || !data.results || data.results.length === 0) {
      throw new Error("Address not found");
    }

    const result = data.results[0];
    const location = result.geometry.location;

    return {
      latitude: location.lat,
      longitude: location.lng,
      address: result.formatted_address,
    };
  } catch (error) {
    throw new Error(`Geocoding failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Convert coordinates to address using GoMaps Pro reverse geocoding
export async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  try {
    const apiKey = import.meta.env.VITE_GOMAPS_API_KEY;
    if (!apiKey) {
      throw new Error("GoMaps Pro API key not configured");
    }

    const response = await fetch(
      `https://maps.gomaps.pro/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error("Reverse geocoding request failed");
    }

    const data = await response.json();

    if (data.status !== "OK" || !data.results || data.results.length === 0) {
      throw new Error("Address not found for coordinates");
    }

    return data.results[0].formatted_address;
  } catch (error) {
    throw new Error(`Reverse geocoding failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Check if geolocation is available
export function isGeolocationAvailable(): boolean {
  return 'geolocation' in navigator;
}