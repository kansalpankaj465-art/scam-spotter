// Store for markers to enable clearing
let markers: any[] = [];

declare global {
  interface Window {
    google: any;
    initMap: () => void;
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

export async function initializeGoogleMaps(container: HTMLElement): Promise<any> {
  // Check if Google Maps is already loaded
  if (window.google && window.google.maps) {
    return createMap(container);
  }

  // Load Google Maps API
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${
      import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyBuP1_Example_Key_Replace_With_Real'
    }&libraries=geometry`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      try {
        const map = createMap(container);
        resolve(map);
      } catch (error) {
        reject(error);
      }
    };

    script.onerror = () => {
      reject(new Error('Failed to load Google Maps API'));
    };

    document.head.appendChild(script);
  });
}

function createMap(container: HTMLElement): any {
  // Default to San Francisco coordinates
  const map = new window.google.maps.Map(container, {
    center: { lat: 37.7749, lng: -122.4194 },
    zoom: 11,
    styles: [
      {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [{ visibility: 'off' }],
      },
    ],
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
  });

  return map;
}

export function createMarker(
  map: any,
  position: { lat: number; lng: number },
  data: MarkerData
): any {
  // Create custom marker icon based on fraud type and trust score
  const baseSize = Math.max(6, Math.min(12, (data.trustScore / 100) * 8 + 4));
  const icon = {
    path: window.google.maps.SymbolPath.CIRCLE,
    scale: data.isNew ? baseSize * 1.5 : baseSize, // Larger size for new reports
    fillColor: data.color,
    fillOpacity: data.isNew ? 0.9 : Math.max(0.6, data.trustScore / 100), // Higher opacity for new/high-trust reports
    strokeColor: data.isNew ? '#ffffff' : '#ffffff',
    strokeWeight: data.isNew ? 3 : 2, // Thicker border for new reports
  };

  const marker = new window.google.maps.Marker({
    position,
    map,
    icon,
    title: data.title,
    animation: window.google.maps.Animation.DROP,
  });

  // Create enhanced info window with HTML content
  const infoWindow = new window.google.maps.InfoWindow({
    content: data.description || `
      <div class="p-2">
        <h4 class="font-semibold text-sm text-gray-900">${data.title}</h4>
        <p class="text-xs text-gray-600 mt-1">${data.identifier}</p>
        <div class="flex items-center justify-between mt-2">
          <span class="text-xs font-medium text-blue-600">${Math.round(data.trustScore)}% Trust</span>
          <span class="text-xs text-gray-500 capitalize">${data.fraudType}</span>
        </div>
        ${data.isNew ? '<div class="text-xs text-red-600 font-bold mt-1">🔥 NEW ALERT</div>' : ''}
      </div>
    `,
  });

  marker.addListener('click', () => {
    // Close other info windows
    markers.forEach(m => {
      if (m.infoWindow) {
        m.infoWindow.close();
      }
    });
    
    infoWindow.open(map, marker);
  });

  // Store reference to info window
  (marker as any).infoWindow = infoWindow;

  markers.push(marker);
  return marker;
}

export function clearMarkers(): void {
  markers.forEach(marker => {
    marker.setMap(null);
  });
  markers = [];
}

export function createMarkerClusterer(map: any, markers: any[]) {
  // Note: This would require the @googlemaps/markerclusterer library
  // For now, we'll just show individual markers
  return markers;
}
