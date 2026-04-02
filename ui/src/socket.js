import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_SOCKET_URL, {
  autoConnect: false,
  auth: (cb) => {
    cb({
      token: localStorage.getItem('token'),
    });
  },
});

// Log all incoming events
socket.onAny((eventName, ...args) => {
  console.log(`[Socket Incoming] ${eventName}:`, args);
});

// Wrap emit to log all outgoing events
const originalEmit = socket.emit;
socket.emit = function (eventName, ...args) {
  console.log(`[Socket Outgoing] ${eventName}:`, args);
  return originalEmit.apply(this, [eventName, ...args]);
};

socket.on('connect', () => {
  console.log('[Socket] Connected:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('[Socket] Disconnected:', reason);
});

socket.on('connect_error', (err) => {
  console.error('[Socket] Connection Error:', err.message);
});

export default socket;
