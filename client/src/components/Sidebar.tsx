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
import { AlertTriangle, Phone, MessageSquare, Shield, ThumbsUp, ThumbsDown } from "lucide-react";
import { toast } from "@/hooks/use-toast";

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

  const form = useForm({
    resolver: zodResolver(insertFraudReportSchema),
    defaultValues: {
      identifier: "",
      fraudType: "",
      description: "",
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

  const onSubmit = (data: any) => {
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
            <FormField
              control={form.control}
              name="fraudType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <AlertTriangle className="text-orange-500 mr-2" size={16} />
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

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <MessageSquare className="text-purple-500 mr-2" size={16} />
                    Message/Details (Optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the scam attempt..."
                      rows={3}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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
