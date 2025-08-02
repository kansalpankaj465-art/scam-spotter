import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertFraudReportSchema } from "@shared/schema";
import type { FraudReport } from "@shared/schema";
import { AlertTriangle, Phone, MessageSquare, Shield, ThumbsUp, ThumbsDown, MapPin, Navigation, Upload, Camera, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { getCurrentLocation, geocodeAddress, isGeolocationAvailable } from "@/lib/locationService";
import { uploadImage, validateImageFile, createImagePreview } from "@/lib/imageUpload";

interface SidebarProps {
  reports: FraudReport[];
  stats?: {
    totalReports: number;
    todayReports: number;
    blockedScams: number;
    fraudTypeCounts: Record<string, number>;
  };
}

const fraudTypeLabels = {
  phishing: "🟢 Phishing Link",
  ponzi: "🔴 Ponzi/Investment Scam",
  tax: "🟡 Tax/Loan Fraud",
  job: "🟠 Fake Job Offer",
  romance: "💜 Romance Scam",
};

const getFraudTypeColor = (type: string) => {
  switch (type) {
    case 'ponzi': return 'bg-red-500';
    case 'tax': return 'bg-orange-500';
    case 'phishing': return 'bg-green-500';
    case 'job': return 'bg-orange-400';
    case 'romance': return 'bg-purple-500';
    default: return 'bg-gray-500';
  }
};

export default function Sidebar({ reports, stats }: SidebarProps) {
  const [userSession] = useState(() => `session_${Date.now()}_${Math.random()}`);
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number, address?: string} | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [manualAddress, setManualAddress] = useState("");
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertFraudReportSchema),
    defaultValues: {
      title: "",
      identifier: "",
      fraudType: "",
      description: "",
      latitude: undefined,
      longitude: undefined,
      address: "",
      evidenceUrl: "",
      location: "",
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/fraud/report", data);
      return res.json();
    },
    onSuccess: () => {
      form.reset();
      toast({
        title: "Report submitted successfully",
        description: "Your fraud report has been submitted and will help protect others.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/fraud/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/fraud/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error submitting report",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const voteMutation = useMutation({
    mutationFn: async ({ reportId, voteType }: { reportId: string; voteType: 'up' | 'down' }) => {
      const res = await apiRequest("POST", "/api/fraud/vote", {
        reportId,
        userSession,
        voteType,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/fraud/reports"] });
    },
    onError: (error: any) => {
      toast({
        title: "Vote failed",
        description: error.message || "You may have already voted on this report.",
        variant: "destructive",
      });
    },
  });

  // Location detection functions
  const handleDetectLocation = async () => {
    if (!isGeolocationAvailable()) {
      toast({
        title: "Location not available",
        description: "Geolocation is not supported by your browser.",
        variant: "destructive",
      });
      return;
    }

    setIsDetectingLocation(true);
    try {
      const location = await getCurrentLocation();
      setCurrentLocation({ lat: location.latitude, lng: location.longitude, address: location.address });
      form.setValue('latitude', location.latitude as number | undefined);
      form.setValue('longitude', location.longitude as number | undefined);
      if (location.address) {
        form.setValue('address', location.address);
      }
      toast({
        title: "Location detected",
        description: location.address || `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`,
      });
    } catch (error) {
      toast({
        title: "Location detection failed",
        description: error instanceof Error ? error.message : "Could not get your location",
        variant: "destructive",
      });
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const handleGeocodeAddress = async () => {
    if (!manualAddress.trim()) {
      toast({
        title: "Address required",
        description: "Please enter an address to convert to coordinates.",
        variant: "destructive",
      });
      return;
    }

    setIsGeocodingAddress(true);
    try {
      const result = await geocodeAddress(manualAddress);
      setCurrentLocation({
        lat: result.latitude,
        lng: result.longitude,
        address: result.address,
      });
      form.setValue('latitude', result.latitude as number | undefined);
      form.setValue('longitude', result.longitude as number | undefined);
      form.setValue('address', result.address);
      toast({
        title: "Address found",
        description: result.address,
      });
    } catch (error) {
      toast({
        title: "Geocoding failed",
        description: error instanceof Error ? error.message : "Could not find address",
        variant: "destructive",
      });
    } finally {
      setIsGeocodingAddress(false);
    }
  };

  // Image upload functions
  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      toast({
        title: "Invalid file",
        description: validationError,
        variant: "destructive",
      });
      return;
    }

    setSelectedImage(file);
    try {
      const preview = await createImagePreview(file);
      setImagePreview(preview);
    } catch (error) {
      toast({
        title: "Preview failed",
        description: "Could not create image preview",
        variant: "destructive",
      });
    }
  };

  const handleImageUpload = async (): Promise<string | null> => {
    if (!selectedImage) return null;

    setIsUploadingImage(true);
    try {
      const result = await uploadImage(selectedImage);
      return result.url;
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Could not upload image",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    form.setValue('evidenceUrl', '');
  };

  const onSubmit = async (data: any) => {
    // Upload image if selected
    if (selectedImage) {
      const imageUrl = await handleImageUpload();
      if (imageUrl) {
        data.evidenceUrl = imageUrl;
      }
    }

    // Include location data
    if (currentLocation) {
      data.latitude = currentLocation.lat;
      data.longitude = currentLocation.lng;
      if (currentLocation.address) {
        data.address = currentLocation.address;
      }
    }

    reportMutation.mutate(data);
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Quick Stats */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Live Stats</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-red-600/10 to-red-500/5 p-3 rounded-lg">
            <div className="text-2xl font-bold text-red-600">{stats?.todayReports || 0}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Reports Today</div>
          </div>
          <div className="bg-gradient-to-br from-green-600/10 to-green-500/5 p-3 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{stats?.blockedScams || 0}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Scams Blocked</div>
          </div>
        </div>
      </div>

      {/* Report Form */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Report New Fraud</h3>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Title Field */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <AlertTriangle className="text-red-500 mr-2" size={16} />
                    Report Title
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Fake Bank Call, Phishing Email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Fraud Type */}
            <FormField
              control={form.control}
              name="fraudType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <Shield className="text-orange-500 mr-2" size={16} />
                    Fraud Type
                  </FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select fraud type..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(fraudTypeLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Contact Information */}
            <FormField
              control={form.control}
              name="identifier"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <Phone className="text-blue-500 mr-2" size={16} />
                    Phone/Email/URL
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., +1-555-123-4567 or suspicious@scam.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Location Detection */}
            <div className="space-y-2">
              <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                <MapPin className="text-green-500 mr-2" size={16} />
                Location
              </FormLabel>
              
              <div className="flex space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDetectLocation}
                  disabled={isDetectingLocation}
                  className="flex-1"
                >
                  <Navigation className="mr-1" size={14} />
                  {isDetectingLocation ? "Detecting..." : "Auto-Detect"}
                </Button>
              </div>
              
              <div className="flex space-x-2">
                <Input
                  placeholder="Or enter address manually..."
                  value={manualAddress}
                  onChange={(e) => setManualAddress(e.target.value)}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGeocodeAddress}
                  disabled={isGeocodingAddress || !manualAddress.trim()}
                >
                  {isGeocodingAddress ? "Finding..." : "Find"}
                </Button>
              </div>
              
              {currentLocation && (
                <div className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                  📍 {currentLocation.address || `${currentLocation.lat.toFixed(4)}, ${currentLocation.lng.toFixed(4)}`}
                </div>
              )}
            </div>

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <MessageSquare className="text-purple-500 mr-2" size={16} />
                    Description
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe what happened..."
                      rows={3}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Evidence Upload */}
            <div className="space-y-2">
              <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                <Camera className="text-indigo-500 mr-2" size={16} />
                Evidence (Optional)
              </FormLabel>
              
              {!selectedImage ? (
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                    id="evidence-upload"
                  />
                  <label htmlFor="evidence-upload" className="cursor-pointer">
                    <Upload className="mx-auto text-gray-400 mb-2" size={24} />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Click to upload screenshot or photo
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      PNG, JPG up to 5MB
                    </p>
                  </label>
                </div>
              ) : (
                <div className="relative">
                  <img
                    src={imagePreview!}
                    alt="Evidence preview"
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={removeImage}
                    className="absolute top-2 right-2 p-1 h-auto"
                  >
                    <X size={12} />
                  </Button>
                  <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                    ✓ {selectedImage.name} ({(selectedImage.size / 1024 / 1024).toFixed(1)}MB)
                  </div>
                </div>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-red-600 to-red-500 text-white hover:from-red-700 hover:to-red-600 transition-all duration-200 transform hover:scale-[1.02]"
              disabled={reportMutation.isPending}
            >
              <Shield className="mr-2" size={16} />
              {reportMutation.isPending ? "Submitting..." : "Submit Report"}
            </Button>
          </form>
        </Form>
      </div>

      {/* Recent Reports */}
      <div className="flex-1 overflow-y-auto p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Reports</h3>
        <div className="space-y-3">
          {reports.slice(0, 10).map((report) => (
            <Card key={report.id} className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
              <CardContent className="p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`w-2 h-2 ${getFraudTypeColor(report.fraudType)} rounded-full`}></span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                        {report.fraudType}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatTimeAgo(report.reportedAt!)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2 truncate">
                      {report.identifier}
                    </p>
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600 hover:bg-green-600/10 p-1 h-auto"
                          onClick={() => voteMutation.mutate({ reportId: report.id, voteType: 'up' })}
                          disabled={voteMutation.isPending}
                        >
                          <ThumbsUp size={12} />
                        </Button>
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {report.upvotes}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-600/10 p-1 h-auto"
                          onClick={() => voteMutation.mutate({ reportId: report.id, voteType: 'down' })}
                          disabled={voteMutation.isPending}
                        >
                          <ThumbsDown size={12} />
                        </Button>
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {report.downvotes}
                        </span>
                      </div>
                      <div className="flex-1 text-right">
                        <span className="text-xs font-medium text-green-600">
                          {Math.round(report.trustScore || 0)}% Trust
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
