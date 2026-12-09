import React, { createContext, useContext, useEffect, useState } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated, token, mockMode } = useAuth();
  const [status, setStatus] = useState({ connected: false, mode: mockMode ? 'Mock Stream' : 'Live Socket' });

  useEffect(() => {
    const unsub = socketService.onStatusChange((next) => setStatus(next));
    return unsub;
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      socketService.connect(token);
    } else {
      socketService.disconnect();
    }
    return () => {
      socketService.disconnect();
    };
  }, [isAuthenticated, token, mockMode]);

  return (
    <SocketContext.Provider value={{ ...status, socket: socketService }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}

export default SocketContext;
