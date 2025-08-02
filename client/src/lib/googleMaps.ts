// Store for markers to enable clearing
let markers: any[] = [];

declare global {
  interface Window {
    GoMaps: any;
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

// Initialize GoMaps Pro
export async function initializeGoogleMaps(container: HTMLElement): Promise<any> {
  // Check if GoMaps Pro is already loaded
  if (window.GoMaps) {
    return createMap(container);
  }

  // Load GoMaps Pro API
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://gomaps.pro/api/js?key=${
      import.meta.env.VITE_GOMAPS_API_KEY || 'AlzaSyrGskkYKmRIjPLb0Y4Gjcnu8H1AlTNaWKj'
    }`;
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
      reject(new Error('Failed to load GoMaps Pro API'));
    };

    document.head.appendChild(script);
  });
}

// Create map instance
function createMap(container: HTMLElement): any {
  const map = new window.GoMaps.Map(container, {
    center: { lat: 37.7749, lng: -122.4194 },
    zoom: 11,
    disableDefaultUI: false,
  });

  return map;
}

// Create fraud report markers
export function createMarker(
  map: any,
  position: { lat: number; lng: number },
  data: MarkerData
): any {
  const marker = new window.GoMaps.Marker({
    position,
    map,
    title: data.title,
    draggable: false,
    icon: {
      url: data.isNew ? '/new-fraud-icon.png' : '/fraud-icon.png',
      scaledSize: { width: 30, height: 30 }
    }
  });

  const infoWindow = new window.GoMaps.InfoWindow({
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
    `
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
