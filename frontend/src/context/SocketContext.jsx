import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_BASE_URL } from '../utils/api';
import { AuthContext } from './AuthContext';

const SocketContext = createContext({ socket: null, connected: false, unreadNotifications: 0, setUnreadNotifications: () => {} });

export function SocketProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!user || !token) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      setConnected(false);
      return;
    }

    const instance = io(SOCKET_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay: 2000,
    });

    instance.on('connect', () => setConnected(true));
    instance.on('disconnect', () => setConnected(false));
    instance.on('notification:new', () => {
      setUnreadNotifications((c) => c + 1);
    });

    setSocket(instance);
    return () => {
      instance.disconnect();
      setConnected(false);
    };
  }, [user?.id]);

  return (
    <SocketContext.Provider
      value={{ socket, connected, unreadNotifications, setUnreadNotifications }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
