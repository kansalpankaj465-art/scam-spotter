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
        console.error('Failed to load Google Maps:', error);
        // Keep the fallback UI
      }
    };

    loadMap();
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
      // Generate pseudo-random coordinates based on report data
      const hash = report.id.split('').reduce((a, b) => {
        a = ((a << 5) - a) + b.charCodeAt(0);
        return a & a;
      }, 0);
      
      const lat = 37.7749 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);
      const lng = -122.4194 + ((hash % 1000) / 10000) * (Math.random() > 0.5 ? 1 : -1);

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

  if (!isMapLoaded) {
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

        {/* Map Container */}
        <div className="w-full h-full bg-gray-200 dark:bg-gray-700 relative">
          <div ref={mapRef} className="w-full h-full">
            {/* Enhanced fallback content while loading Google Maps */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-green-100 dark:from-gray-700 dark:to-gray-800">
              {/* Simulated markers for visual feedback with enhanced styling */}
              {filteredReports.slice(0, 12).map((report, index) => (
                <div
                  key={report.id}
                  className={`absolute w-5 h-5 rounded-full border-2 border-white shadow-lg cursor-pointer hover:scale-125 transition-all duration-200 transform -translate-x-1/2 -translate-y-1/2 ${
                    newReportIds.has(report.id) ? 'animate-ping' : ''
                  }`}
                  style={{
                    backgroundColor: fraudTypeColors[report.fraudType as keyof typeof fraudTypeColors] || '#6B7280',
                    top: `${20 + (index * 6) % 60}%`,
                    left: `${25 + (index * 8) % 50}%`,
                    opacity: Math.max(0.7, (report.trustScore || 0) / 100),
                  }}
                  title={`${fraudTypeIcons[report.fraudType as keyof typeof fraudTypeIcons]} ${report.fraudType} - ${Math.round(report.trustScore || 0)}% Trust`}
                />
              ))}
              
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-center">
                <div className="animate-spin mb-4">
                  <MapPin size={48} className="mx-auto" />
                </div>
                <p className="text-sm font-semibold">Loading Interactive Fraud Map...</p>
                <p className="text-xs mt-1">Real-time scam detection system</p>
                <div className="mt-3 flex items-center justify-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs">Live updates active</span>
                </div>
              </div>
            </div>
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
