import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { initializeGoogleMaps, createMarker, clearMarkers } from "@/lib/googleMaps";
import type { FraudReport } from "@shared/schema";
import { MapPin } from "lucide-react";

interface FraudMapProps {
  reports: FraudReport[];
}

const fraudTypeColors = {
  ponzi: '#EF4444',      // red
  tax: '#F59E0B',        // orange
  phishing: '#10B981',   // green
  job: '#F97316',        // orange-400
  romance: '#8B5CF6',    // purple
};

const fraudTypeCounts = (reports: FraudReport[]) => {
  const counts: Record<string, number> = {};
  reports.forEach(report => {
    counts[report.fraudType] = (counts[report.fraudType] || 0) + 1;
  });
  return counts;
};

export default function FraudMap({ reports }: FraudMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const counts = fraudTypeCounts(reports);

  useEffect(() => {
    const loadMap = async () => {
      if (!mapRef.current) return;

      try {
        const map = await initializeGoogleMaps(mapRef.current);
        mapInstanceRef.current = map;
        setIsMapLoaded(true);
      } catch (error) {
        console.error('Failed to load Google Maps:', error);
        // Keep the fallback UI
      }
    };

    loadMap();
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    // Clear existing markers
    clearMarkers();

    // Add markers for each report
    reports.forEach((report, index) => {
      // Generate pseudo-random coordinates based on report data
      const hash = report.id.split('').reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0);
        return a & a;
      }, 0);
      
      const lat = 37.7749 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);
      const lng = -122.4194 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);

      const color = fraudTypeColors[report.fraudType as keyof typeof fraudTypeColors] || '#6B7280';
      
      createMarker(
        mapInstanceRef.current!,
        { lat, lng },
        {
          color,
          title: `${report.fraudType.charAt(0).toUpperCase() + report.fraudType.slice(1)} Scam`,
          description: `${report.identifier} - ${Math.round(report.trustScore || 0)}% Trust`,
          fraudType: report.fraudType,
          trustScore: report.trustScore || 0,
          identifier: report.identifier,
        }
      );
    });
  }, [reports, isMapLoaded]);

  if (!isMapLoaded) {
    return (
      <div className="flex-1 relative">
        {/* Map Controls */}
        {showControls && (
          <Card className="absolute top-4 left-4 z-10">
            <CardContent className="p-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Fraud Types</h3>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Ponzi/Investment ({counts.ponzi || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Tax/Loan ({counts.tax || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Phishing ({counts.phishing || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Job Scams ({counts.job || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Romance ({counts.romance || 0})
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Map Container */}
        <div className="w-full h-full bg-gray-200 dark:bg-gray-700 relative">
          <div ref={mapRef} className="w-full h-full">
            {/* Fallback content while loading Google Maps */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-green-100 dark:from-gray-700 dark:to-gray-800">
              {/* Simulated markers for visual feedback */}
              {reports.slice(0, 8).map((report, index) => (
                <div
                  key={report.id}
                  className={`absolute w-4 h-4 rounded-full border-2 border-white shadow-lg cursor-pointer hover:scale-110 transition-transform transform -translate-x-1/2 -translate-y-1/2`}
                  style={{
                    backgroundColor: fraudTypeColors[report.fraudType as keyof typeof fraudTypeColors] || '#6B7280',
                    top: `${25 + (index * 8) % 50}%`,
                    left: `${30 + (index * 12) % 40}%`,
                  }}
                  title={`${report.fraudType} - ${Math.round(report.trustScore || 0)}% Trust`}
                />
              ))}
              
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-center">
                <MapPin size={48} className="mx-auto mb-2" />
                <p className="text-sm">Loading Google Maps...</p>
                <p className="text-xs mt-1">Fraud detection system active</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative">
      {/* Map Controls */}
      {showControls && (
        <Card className="absolute top-4 left-4 z-10">
          <CardContent className="p-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Fraud Types</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Ponzi/Investment ({counts.ponzi || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Tax/Loan ({counts.tax || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Phishing ({counts.phishing || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Job Scams ({counts.job || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Romance ({counts.romance || 0})
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Google Maps Container */}
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
