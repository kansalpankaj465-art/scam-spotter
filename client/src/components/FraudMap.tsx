import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { initializeGoogleMaps, createMarker, clearMarkers } from "@/lib/googleMaps";
import type { FraudReport } from "@shared/schema";
import { MapPin, Search, Filter, Clock, TrendingUp, Shield, Eye, EyeOff } from "lucide-react";

interface FraudMapProps {
  reports: FraudReport[];
}

type FilterType = 'all' | 'phishing' | 'ponzi' | 'tax' | 'job' | 'romance';
type TimeFilter = 'all' | 'today' | 'week' | 'month';
type RiskFilter = 'all' | 'high' | 'medium' | 'low';

const fraudTypeColors = {
  ponzi: '#EF4444',      // red - investment scams
  tax: '#F59E0B',        // orange - tax/loan fraud
  phishing: '#10B981',   // green - phishing/fake websites
  job: '#F97316',        // orange-400 - job scams
  romance: '#8B5CF6',    // purple - romance scams
};

const fraudTypeIcons = {
  ponzi: '💰',
  tax: '🏛️', 
  phishing: '🎣',
  job: '💼',
  romance: '💕',
};

const fraudTypeLabels = {
  ponzi: "Investment/Ponzi Scam",
  tax: "Tax/Loan Fraud", 
  phishing: "Phishing/Fake Website",
  job: "Job Scam",
  romance: "Romance Scam",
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
  const mapInstanceRef = useRef<any | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  
  // Filter states
  const [fraudTypeFilter, setFraudTypeFilter] = useState<FilterType>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newReportIds, setNewReportIds] = useState<Set<string>>(new Set());

  // Filter reports based on current filters
  const filteredReports = reports.filter(report => {
    // Fraud type filter
    if (fraudTypeFilter !== 'all' && report.fraudType !== fraudTypeFilter) return false;
    
    // Time filter
    if (timeFilter !== 'all') {
      const reportDate = new Date(report.reportedAt!);
      const now = new Date();
      const daysDiff = (now.getTime() - reportDate.getTime()) / (1000 * 3600 * 24);
      
      if (timeFilter === 'today' && daysDiff > 1) return false;
      if (timeFilter === 'week' && daysDiff > 7) return false;
      if (timeFilter === 'month' && daysDiff > 30) return false;
    }
    
    // Risk filter
    if (riskFilter !== 'all') {
      const trustScore = report.trustScore || 0;
      if (riskFilter === 'high' && trustScore < 80) return false;
      if (riskFilter === 'medium' && (trustScore < 50 || trustScore >= 80)) return false;
      if (riskFilter === 'low' && trustScore >= 50) return false;
    }
    
    // Search filter
    if (searchQuery && !report.identifier.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    return true;
  });

  const counts = fraudTypeCounts(filteredReports);

  useEffect(() => {
    const loadMap = async () => {
      if (!mapRef.current) return;

      try {
        const map = await initializeGoogleMaps(mapRef.current);
        mapInstanceRef.current = map;
        setIsMapLoaded(true);
      } catch (error) {
        console.error('Failed to load GoMaps Pro:', error);
        setMapFailed(true);
      }
    };

    loadMap();
    
    // Set a timeout to show dummy map if GoMaps Pro takes too long
    const timeout = setTimeout(() => {
      if (!isMapLoaded) {
        console.log('GoMaps Pro failed to load, showing demo map');
        setMapFailed(true);
      }
    }, 3000);
    
    return () => clearTimeout(timeout);
  }, []);

  // Track new reports for blinking animation
  useEffect(() => {
    const newIds = new Set(reports.slice(-3).map(r => r.id)); // Latest 3 reports
    setNewReportIds(newIds);
    
    // Remove blinking effect after 10 seconds
    const timeout = setTimeout(() => {
      setNewReportIds(new Set());
    }, 10000);
    
    return () => clearTimeout(timeout);
  }, [reports.length]);

  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    // Clear existing markers
    clearMarkers();

    // Add markers for each filtered report
    filteredReports.forEach((report, index) => {
      // Use real coordinates if available, otherwise generate pseudo-random ones
      let lat, lng;
      
      if (report.latitude && report.longitude) {
        // Use actual GPS coordinates
        lat = report.latitude;
        lng = report.longitude;
      } else {
        // Generate pseudo-random coordinates based on report data (fallback)
        const hash = report.id.split('').reduce((a, b) => {
          a = ((a << 5) - a) + b.charCodeAt(0);
          return a & a;
        }, 0);
        
        lat = 37.7749 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);
        lng = -122.4194 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);
      }

      const color = fraudTypeColors[report.fraudType as keyof typeof fraudTypeColors] || '#6B7280';
      const isNew = newReportIds.has(report.id);
      
      createMarker(
        mapInstanceRef.current!,
        { lat, lng },
        {
          color,
          title: `${fraudTypeIcons[report.fraudType as keyof typeof fraudTypeIcons]} ${fraudTypeLabels[report.fraudType as keyof typeof fraudTypeLabels]}`,
          description: `
            <div class="p-2">
              <h4 class="font-semibold text-sm text-gray-900 mb-2">${fraudTypeLabels[report.fraudType as keyof typeof fraudTypeLabels]}</h4>
              <p class="text-xs text-gray-600 mb-2">${report.identifier}</p>
              ${report.description ? `<p class="text-xs text-gray-500 mb-2">"${report.description}"</p>` : ''}
              <div class="flex items-center justify-between">
                <span class="text-xs font-medium ${report.trustScore! >= 80 ? 'text-red-600' : report.trustScore! >= 50 ? 'text-orange-600' : 'text-green-600'}">${Math.round(report.trustScore || 0)}% Trust</span>
                <span class="text-xs text-gray-500">${report.upvotes}👍 ${report.downvotes}👎</span>
              </div>
              <div class="text-xs text-gray-400 mt-1">
                Reported: ${new Date(report.reportedAt!).toLocaleDateString()}
              </div>
            </div>
          `,
          fraudType: report.fraudType,
          trustScore: report.trustScore || 0,
          identifier: report.identifier,
          isNew,
        }
      );
    });
  }, [filteredReports, isMapLoaded, newReportIds]);

  // Always show interactive demo map (GoMaps Pro fallback)
  if (!isMapLoaded || mapFailed || true) {
    return (
      <div className="flex-1 relative">
        {/* Enhanced Filter Controls */}
        {showFilters && (
          <Card className="absolute top-4 left-4 z-10 w-80">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center">
                  <Filter size={16} className="mr-2" />
                  Fraud Map Filters
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(false)}
                  className="p-1 h-auto"
                >
                  <EyeOff size={14} />
                </Button>
              </div>
              
              {/* Search */}
              <div className="mb-3">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Search phone/email/URL..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 text-xs"
                  />
                </div>
              </div>

              {/* Filters */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Fraud Type</label>
                  <Select value={fraudTypeFilter} onValueChange={(value: FilterType) => setFraudTypeFilter(value)}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="ponzi">💰 Investment/Ponzi</SelectItem>
                      <SelectItem value="tax">🏛️ Tax/Loan Fraud</SelectItem>
                      <SelectItem value="phishing">🎣 Phishing</SelectItem>
                      <SelectItem value="job">💼 Job Scams</SelectItem>
                      <SelectItem value="romance">💕 Romance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Time Range</label>
                  <Select value={timeFilter} onValueChange={(value: TimeFilter) => setTimeFilter(value)}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">Last 7 Days</SelectItem>
                      <SelectItem value="month">Last 30 Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Risk Level</label>
                  <Select value={riskFilter} onValueChange={(value: RiskFilter) => setRiskFilter(value)}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="high">🔴 High Risk (80%+)</SelectItem>
                      <SelectItem value="medium">🟡 Medium Risk (50-79%)</SelectItem>
                      <SelectItem value="low">🟢 Low Risk (0-49%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Results Summary */}
              <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>Showing {filteredReports.length} of {reports.length}</span>
                  <Badge variant="outline" className="text-xs">
                    {reports.length} Total Reports
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Legend */}
        {showControls && (
          <Card className="absolute top-4 right-4 z-10">
            <CardContent className="p-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                <Shield size={16} className="mr-2" />
                Fraud Hotspots
              </h3>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    💰 Investment ({counts.ponzi || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    🏛️ Tax/Loan ({counts.tax || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    🎣 Phishing ({counts.phishing || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    💼 Job Scams ({counts.job || 0})
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    💕 Romance ({counts.romance || 0})
                  </span>
                </div>
              </div>

              {/* Live Activity Indicator */}
              <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-600">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">Live Updates</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Show Filters Button (when hidden) */}
        {!showFilters && (
          <Button
            onClick={() => setShowFilters(true)}
            className="absolute top-4 left-4 z-10"
            size="sm"
          >
            <Eye size={16} className="mr-2" />
            Show Filters
          </Button>
        )}

        {/* Map Container - Interactive Dummy Map */}
        <div className="w-full h-full bg-gradient-to-br from-blue-50 to-green-50 dark:from-gray-800 dark:to-gray-900 relative overflow-hidden">
          <div ref={mapRef} className="w-full h-full relative">
            {/* Grid overlay to simulate map */}
            <div className="absolute inset-0 opacity-20">
              {Array.from({ length: 20 }, (_, i) => (
                <div key={`h-${i}`} className="absolute w-full h-px bg-gray-400" style={{ top: `${i * 5}%` }} />
              ))}
              {Array.from({ length: 20 }, (_, i) => (
                <div key={`v-${i}`} className="absolute h-full w-px bg-gray-400" style={{ left: `${i * 5}%` }} />
              ))}
            </div>
            
            {/* Interactive fraud markers */}
            {filteredReports.map((report, index) => {
              // Use real coordinates if available, otherwise use dummy positioning
              let top, left;
              
              if (report.latitude && report.longitude) {
                // Convert lat/lng to relative positioning for demo map
                // This is a simplified conversion - in real maps this would be more complex
                const normalizedLat = (report.latitude - 30) / 20; // Normalize to 0-1 range
                const normalizedLng = (report.longitude + 130) / 40; // Normalize to 0-1 range
                top = `${Math.max(10, Math.min(90, 50 + normalizedLat * 40))}%`;
                left = `${Math.max(10, Math.min(90, 50 + normalizedLng * 40))}%`;
              } else {
                // Improved fallback positioning - spread markers across the map
                // Create multiple hash sources for better distribution
                const idHash = report.id.split('').reduce((a, b) => {
                  a = ((a << 5) - a) + b.charCodeAt(0);
                  return a & a;
                }, 0);
                
                const identifierHash = report.identifier.split('').reduce((a, b) => {
                  a = ((a << 3) - a) + b.charCodeAt(0);
                  return a & a;
                }, 0);
                
                const typeHash = report.fraudType.split('').reduce((a, b) => {
                  a = ((a << 2) - a) + b.charCodeAt(0);
                  return a & a;
                }, 0);
                
                // Combine multiple factors for better distribution
                const combinedHash = Math.abs(idHash + identifierHash + typeHash);
                
                // Use index and time-based offset for additional spread
                const timeOffset = report.reportedAt ? new Date(report.reportedAt).getTime() % 1000 : 0;
                const indexOffset = index * 73; // Prime number for better distribution
                
                // Calculate positions with better spread across the entire map
                const topHash = (combinedHash + timeOffset + indexOffset) % 10000;
                const leftHash = (combinedHash * 31 + indexOffset * 17 + timeOffset * 13) % 10000;
                
                top = `${15 + (topHash % 70)}%`; // 15% to 85% range
                left = `${15 + (leftHash % 70)}%`; // 15% to 85% range
              }
              
              return (
                <div
                  key={report.id}
                  className={`absolute w-6 h-6 rounded-full border-2 border-white shadow-lg cursor-pointer hover:scale-125 transition-all duration-200 transform -translate-x-1/2 -translate-y-1/2 group z-10 ${
                    newReportIds.has(report.id) ? 'animate-pulse' : ''
                  }`}
                  style={{
                    backgroundColor: fraudTypeColors[report.fraudType as keyof typeof fraudTypeColors] || '#6B7280',
                    top,
                    left,
                  }}
                  title={`${fraudTypeIcons[report.fraudType as keyof typeof fraudTypeIcons]} ${fraudTypeLabels[report.fraudType as keyof typeof fraudTypeLabels]}`}
                >
                  <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2 min-w-48 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                    <h4 className="text-xs font-semibold text-gray-900 dark:text-white mb-1">
                      {fraudTypeIcons[report.fraudType as keyof typeof fraudTypeIcons]} {report.title || fraudTypeLabels[report.fraudType as keyof typeof fraudTypeLabels]}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{report.identifier}</p>
                    {report.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-500 mb-1 truncate">"{report.description}"</p>
                    )}
                    {report.address && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 mb-1 truncate">📍 {report.address}</p>
                    )}
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-medium ${
                        (report.trustScore || 0) >= 80 ? 'text-red-600' : 
                        (report.trustScore || 0) >= 50 ? 'text-orange-600' : 'text-green-600'
                      }`}>
                        {Math.round(report.trustScore || 0)}% Trust
                      </span>
                      <span className="text-gray-500">
                        {report.upvotes}👍 {report.downvotes}👎
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {new Date(report.reportedAt!).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                    {fraudTypeIcons[report.fraudType as keyof typeof fraudTypeIcons]}
                  </div>
                </div>
              );
            })}
            
            {/* Loading message when maps are still trying to load */}
            {!mapFailed && (
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-center bg-white/90 dark:bg-gray-800/90 p-4 rounded-lg">
                <div className="animate-spin mb-2">
                  <MapPin size={32} className="mx-auto" />
                </div>
                <p className="text-sm font-semibold">Loading Maps...</p>
              </div>
            )}
            
            {/* Demo mode indicator */}
            {mapFailed && (
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-2">
                <p className="text-xs text-yellow-800 dark:text-yellow-200 text-center">
                  📍 Interactive Fraud Map (Demo Mode)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative">
      {/* Enhanced Filter Controls */}
      {showFilters && (
        <Card className="absolute top-4 left-4 z-10 w-80">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center">
                <Filter size={16} className="mr-2" />
                Fraud Map Filters
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(false)}
                className="p-1 h-auto"
              >
                <EyeOff size={14} />
              </Button>
            </div>
            
            {/* Search */}
            <div className="mb-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search phone/email/URL..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 text-xs"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Fraud Type</label>
                <Select value={fraudTypeFilter} onValueChange={(value: FilterType) => setFraudTypeFilter(value)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="ponzi">💰 Investment/Ponzi</SelectItem>
                    <SelectItem value="tax">🏛️ Tax/Loan Fraud</SelectItem>
                    <SelectItem value="phishing">🎣 Phishing</SelectItem>
                    <SelectItem value="job">💼 Job Scams</SelectItem>
                    <SelectItem value="romance">💕 Romance</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Time Range</label>
                <Select value={timeFilter} onValueChange={(value: TimeFilter) => setTimeFilter(value)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">Last 7 Days</SelectItem>
                    <SelectItem value="month">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Risk Level</label>
                <Select value={riskFilter} onValueChange={(value: RiskFilter) => setRiskFilter(value)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    <SelectItem value="high">🔴 High Risk (80%+)</SelectItem>
                    <SelectItem value="medium">🟡 Medium Risk (50-79%)</SelectItem>
                    <SelectItem value="low">🟢 Low Risk (0-49%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Results Summary */}
            <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                <span>Showing {filteredReports.length} of {reports.length}</span>
                <Badge variant="outline" className="text-xs">
                  {reports.length} Total Reports
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Legend */}
      {showControls && (
        <Card className="absolute top-4 right-4 z-10">
          <CardContent className="p-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
              <Shield size={16} className="mr-2" />
              Fraud Hotspots
            </h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  💰 Investment ({counts.ponzi || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  🏛️ Tax/Loan ({counts.tax || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  🎣 Phishing ({counts.phishing || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  💼 Job Scams ({counts.job || 0})
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  💕 Romance ({counts.romance || 0})
                </span>
              </div>
            </div>

            {/* Live Activity Indicator */}
            <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-600">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">Live Updates</span>
              </div>
              {newReportIds.size > 0 && (
                <div className="flex items-center space-x-2 mt-1">
                  <TrendingUp size={12} className="text-red-500" />
                  <span className="text-xs text-red-600 font-medium">
                    {newReportIds.size} New Alert{newReportIds.size > 1 ? 's' : ''}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Show Filters Button (when hidden) */}
      {!showFilters && (
        <Button
          onClick={() => setShowFilters(true)}
          className="absolute top-4 left-4 z-10"
          size="sm"
        >
          <Eye size={16} className="mr-2" />
          Show Filters
        </Button>
      )}

      {/* Google Maps Container */}
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
