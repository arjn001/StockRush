import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import router from './router';
import { useAlerts } from './hooks/useAlerts';
import { realtimeService } from './services/realtimeService';
import { useCurrentUser } from './hooks/useCurrentUser';

function App() {
  const { user } = useCurrentUser();

  // Initialize Socket.IO connection when user is logged in
  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('authToken');
      if (token) {
        realtimeService.connect(token).catch((error) => {
          console.error('Failed to connect to realtime service:', error);
        });
      }
    }

    return () => {
      // Optionally disconnect on unmount
      // realtimeService.disconnect();
    };
  }, [user]);

  // Mount global alert listener
  useAlerts();

  return <RouterProvider router={router} />;
}

export default App;
