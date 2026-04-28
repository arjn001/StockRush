import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import router from './router';
import { useAlerts } from './hooks/useAlerts';
import { realtimeService } from './services/realtimeService';

function App() {
  // Initialize Socket.IO connection when user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const rawUser = localStorage.getItem('user');

    if (token && rawUser) {
      realtimeService.connect(token).catch((error) => {
        // Socket.IO connection failed - user can still use app without realtime features
      });
    }

    return () => {
      // Optionally disconnect on unmount
      // realtimeService.disconnect();
    };
  }, []);

  // Mount global alert listener
  useAlerts();

  return <RouterProvider router={router} />;
}

export default App;
