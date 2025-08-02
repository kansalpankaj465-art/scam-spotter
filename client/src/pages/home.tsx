import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import FraudMap from "@/components/FraudMap";
import AlertToast from "@/components/AlertToast";
import RealtimeNotifications from "@/components/RealtimeNotifications";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useNotifications } from "@/hooks/useNotifications";
import type { FraudReport } from "@shared/schema";

export default function Home() {
  const { data: reports = [], refetch } = useQuery<FraudReport[]>({
    queryKey: ["/api/fraud/reports"],
  });

  const { data: stats } = useQuery<{
    totalReports: number;
    todayReports: number;
    blockedScams: number;
    fraudTypeCounts: Record<string, number>;
  }>({
    queryKey: ["/api/fraud/stats"],
  });

  const { isConnected } = useWebSocket({
    onNewReport: () => {
      refetch();
    },
    onTrustScoreUpdate: () => {
      refetch();
    },
  });

  const { notifications, alert, dismissAlert } = useNotifications();

  return (
    <div className="font-inter bg-gray-50 dark:bg-gray-900 min-h-screen">
      <Header alertCount={notifications.length} />
      
      <div className="flex h-[calc(100vh-4rem)]">
        <Sidebar reports={reports} stats={stats} />
        <FraudMap reports={reports} />
      </div>

      <AlertToast alert={alert} onDismiss={dismissAlert} />
      <RealtimeNotifications notifications={notifications} />
    </div>
  );
}
