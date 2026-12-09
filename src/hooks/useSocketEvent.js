import { useEffect, useRef } from 'react';
import socketService from '../services/socket';

/**
 * Subscribe to a Socket.IO event (works in both live and mock-timer modes).
 */
export function useSocketEvent(eventName, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!eventName) return undefined;
    return socketService.on(eventName, (payload) => {
      handlerRef.current?.(payload);
    });
  }, [eventName]);
}

export default useSocketEvent;
