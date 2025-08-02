import { useState, useEffect } from "react";
import { useWebSocket } from "./useWebSocket";

interface Notification {
  id: string;
  title: string;
  message: string;
  icon: string;
  timestamp: Date;
}

interface Alert {
  message: string;
  trustScore: number;
  riskLevel: 'high' | 'medium' | 'low';
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [alert, setAlert] = useState<Alert | null>(null);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const addNotification = (title: string, message: string, icon: string = 'plus') => {
    const notification: Notification = {
      id: `notif_${Date.now()}_${Math.random()}`,
      title,
      message,
      icon,
      timestamp: new Date(),
    };

    setNotifications(prev => [notification, ...prev.slice(0, 4)]); // Keep only 5 most recent

    // Browser notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
      });
    }

    // Auto-remove after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 5000);
  };

  const showAlert = (message: string, trustScore: number, riskLevel: 'high' | 'medium' | 'low') => {
    setAlert({ message, trustScore, riskLevel });

    // Browser notification for high-risk alerts
    if (riskLevel === 'high' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('⚠️ High Risk Scam Alert!', {
        body: message,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        requireInteraction: true,
      });
    }

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      setAlert(null);
    }, 10000);
  };

  const dismissAlert = () => {
    setAlert(null);
  };

  const { isConnected } = useWebSocket({
    onNewReport: (data) => {
      addNotification(
        'New Fraud Report',
        `${data.fraudType} scam reported in your area`,
        'plus'
      );

      // Check if this might trigger an alert for the user
      if ((data.trustScore || 0) > 70) {
        showAlert(
          `${data.fraudType} scam detected - ${data.identifier}`,
          data.trustScore || 0,
          data.trustScore >= 80 ? 'high' : 'medium'
        );
      }
    },
    onTrustScoreUpdate: (data) => {
      if (data.trustScore > 80) {
        addNotification(
          'Trust Score Updated',
          `Report confidence increased to ${Math.round(data.trustScore)}%`,
          'trending'
        );
      }
    },
  });

  return {
    notifications,
    alert,
    addNotification,
    showAlert,
    dismissAlert,
    isConnected,
  };
}
