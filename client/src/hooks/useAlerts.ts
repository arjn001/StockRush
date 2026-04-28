import { useEffect } from 'react';
import { toast } from 'sonner';
import { realtimeService, type AlertTriggered } from '../services/realtimeService';

/**
 * Hook to listen for alert triggers and display toast notifications
 * Call this once in App.tsx to set up global alert listener
 */
export const useAlerts = () => {
  useEffect(() => {
    if (!realtimeService.isConnected()) {
      return;
    }

    const unsubscribe = realtimeService.subscribeAlerts((alert: AlertTriggered) => {
      const message = `Price Alert: ${alert.symbol} ${alert.type === 'above' ? '↑' : '↓'} $${alert.threshold.toFixed(2)} - Current: $${alert.currentPrice.toFixed(2)}`;

      toast.success(message, {
        description: `Alert triggered at ${new Date(alert.triggeredAt).toLocaleTimeString()}`,
        duration: 5000,
      });
    });

    return () => {
      unsubscribe();
    };
  }, []);
};
