import { Shield, X } from "lucide-react";

interface Alert {
  message: string;
  trustScore: number;
  riskLevel: 'high' | 'medium' | 'low';
}

interface AlertToastProps {
  alert: Alert | null;
  onDismiss: () => void;
}

export default function AlertToast({ alert, onDismiss }: AlertToastProps) {
  if (!alert) return null;

  return (
    <div className="fixed top-20 right-4 z-50 bg-gradient-to-r from-red-600 to-red-500 text-white p-4 rounded-lg shadow-xl border border-red-300 max-w-sm transform transition-transform duration-300">
      <div className="flex items-start space-x-3">
        <div className="bg-white/20 p-2 rounded-full">
          <Shield size={20} />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-sm">⚠️ Scam Alert Detected!</h4>
          <p className="text-xs opacity-90 mt-1">{alert.message}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs bg-white/20 px-2 py-1 rounded">
              {Math.round(alert.trustScore)}% Trust Score
            </span>
            <button 
              className="text-xs hover:bg-white/20 px-2 py-1 rounded transition-colors"
              onClick={onDismiss}
            >
              <X size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
