import { X, Plus, AlertTriangle, TrendingUp } from "lucide-react";

interface Notification {
  id: string;
  title: string;
  message: string;
  icon: string;
  timestamp: Date;
}

interface RealtimeNotificationsProps {
  notifications: Notification[];
}

export default function RealtimeNotifications({ notifications }: RealtimeNotificationsProps) {
  const getIcon = (iconType: string) => {
    switch (iconType) {
      case 'plus': return <Plus size={16} />;
      case 'alert': return <AlertTriangle size={16} />;
      case 'trending': return <TrendingUp size={16} />;
      default: return <Plus size={16} />;
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.slice(0, 3).map((notification) => (
        <div
          key={notification.id}
          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 transform transition-all duration-300"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600/10 text-blue-600 rounded-full flex items-center justify-center">
              {getIcon(notification.icon)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {notification.title}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {notification.message}
              </p>
            </div>
            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <X size={12} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
