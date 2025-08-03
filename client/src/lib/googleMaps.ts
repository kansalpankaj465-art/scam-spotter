// googlemaps.ts - Updated for GoMaps Pro proper usage

let markers: any[] = [];

declare global {
  interface Window {
    GoMaps: any;
    google: any;
  }
}

interface MarkerData {
  color: string;
  title: string;
  description: string;
  fraudType: string;
  trustScore: number;
  identifier: string;
  isNew?: boolean;
}

const GOMAPS_API_KEY = import.meta.env.VITE_GOMAPS_API_KEY;

/**
 * Initialize GoMaps Pro
 */
export async function initializeGoogleMaps(container: HTMLElement): Promise<any> {
  console.log("🚀 Initializing GoMaps Pro...");
  console.log("🔑 API Key:", GOMAPS_API_KEY);

  if (window.GoMaps) {
    console.log("✅ GoMaps already loaded");
    return createMap(container);
  }

  return new Promise((resolve, reject) => {
    const scriptUrl = `https://maps.gomaps.pro/maps/api/js?key=${GOMAPS_API_KEY}&loading=async`;
    console.log("📜 Injecting script:", scriptUrl);

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      console.log("✅ Script loaded");
      if (window.GoMaps) {
        console.log("✅ GoMaps API ready");
        resolve(createMap(container));
      } else {
        reject(new Error("GoMaps library not available"));
      }
    };

    script.onerror = () => reject(new Error("Failed to load GoMaps API"));
    document.head.appendChild(script);
  });
}

/**
 * Create map instance using GoMaps Pro API
 */
function createMap(container: HTMLElement): any {
  console.log("🗺️ Creating map instance...");

  if (!window.GoMaps) {
    console.error("❌ GoMaps library not found, cannot create map");
    throw new Error("GoMaps library not loaded");
  }

  const map = window.GoMaps.createMap(container, {
    center: { lat: 37.7749, lng: -122.4194 },
    zoom: 11,
    disableDefaultUI: false,
  });

  console.log("✅ Map instance created:", map);
  return map;
}

/**
 * Create fraud marker on the map using GoMaps Pro API
 */
export function createMarker(
  map: any,
  position: { lat: number; lng: number },
  data: MarkerData
): any {
  console.log(`📍 Creating marker at (${position.lat}, ${position.lng})`, data);

  if (!window.GoMaps) {
    throw new Error("GoMaps library not loaded");
  }

  const marker = window.GoMaps.createMarker(map, {
    position,
    title: data.title,
    icon: data.isNew ? "/new-fraud-icon.png" : "/fraud-icon.png",
  });

  const infoWindow = window.GoMaps.createInfoWindow({
    content: `
      <div style="padding:8px; font-family:sans-serif;">
        <h4 style="margin:0 0 4px 0;">${data.title}</h4>
        <p style="margin:0 0 8px 0; font-size:12px; color:#666;">${data.identifier}</p>
        <div style="display:flex; justify-content:space-between; font-size:12px;">
          <span style="color:#0070BA; font-weight:600;">${Math.round(data.trustScore)}% Trust</span>
          <span style="text-transform:capitalize; color:#888;">${data.fraudType}</span>
        </div>
        ${
          data.isNew
            ? '<div style="color:#d32f2f; font-weight:bold; margin-top:6px;">🔥 NEW ALERT</div>'
            : ""
        }
      </div>
    `,
  });

  marker.addListener("click", () => {
    markers.forEach((m) => m.infoWindow?.close?.());
    infoWindow.open(map, marker);
  });

  (marker as any).infoWindow = infoWindow;
  markers.push(marker);
  return marker;
}

/**
 * Clear all markers from map
 */
export function clearMarkers(): void {
  console.log("🧹 Clearing markers...");
  markers.forEach((marker) => marker.setMap(null));
  markers = [];
}

/**
 * Fetch place suggestions (autocomplete) from GoMaps Pro API
 */
export async function fetchPlaceSuggestions(input: string) {
  console.log("🔎 Fetching place suggestions for:", input);
  if (!input.trim()) return [];

  try {
    const response = await fetch(
      `https://maps.gomaps.pro/maps/api/place/autocomplete/json?input=${encodeURIComponent(
        input
      )}&key=${GOMAPS_API_KEY}`
    );
    const data = await response.json();
    return data.predictions || [];
  } catch (error) {
    console.error("❌ Error fetching place suggestions:", error);
    return [];
  }
}

/**
 * Fetch place details from GoMaps Pro API
 */
export async function getPlaceDetails(placeId: string) {
  console.log("📌 Fetching place details for:", placeId);
  try {
    const response = await fetch(
      `https://maps.gomaps.pro/maps/api/place/details/json?place_id=${placeId}&key=${GOMAPS_API_KEY}`
    );
    const data = await response.json();
    return data.result?.geometry?.location;
  } catch (error) {
    console.error("❌ Error fetching place details:", error);
    return null;
  }
}
