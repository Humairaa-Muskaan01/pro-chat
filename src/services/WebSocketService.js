import { Client } from '@stomp/stompjs';

const DEFAULT_WS_URL = 'wss://chat-backend-ftp1.onrender.com/ws';

function getWebSocketUrl() {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }
  return import.meta.env.VITE_WS_URL || DEFAULT_WS_URL;
}

let stompClient = null;

/**
 * Connect to WebSocket with JWT.
 *
 * STOMP CONNECT header: Authorization: Bearer <token>
 * JwtChannelInterceptor extracts "username" claim -> principal
 * Also calls presenceService.userConnected(username) on CONNECT
 *
 * Subscribe: /user/queue/messages
 * Receives: MessageDto { senderUsername, recipientUsername, message, timestamp, chatType }
 *
 * IMPORTANT: Backend sends a copy of every sent message back to the sender.
 * The frontend must NOT manually add sent messages — wait for the WebSocket echo.
 */
export function connect(token, onMessageReceived, onConnect, onDisconnect, onError) {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
  }

  const client = new Client({
    brokerURL: getWebSocketUrl(),
    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,

    onConnect: () => {
      if (stompClient !== client) return;

      client.subscribe('/user/queue/messages', (frame) => {
        try {
          const body = JSON.parse(frame.body);
          onMessageReceived(body);
        } catch (e) {
          console.error('Failed to parse message:', e);
        }
      });

      if (onConnect) onConnect();
    },

    onDisconnect: () => {
      if (onDisconnect) onDisconnect();
    },

    onStompError: (frame) => {
      const msg = frame.headers?.['message'] || 'STOMP error';
      console.error('STOMP error:', msg);
      if (onError) onError(msg);
    },

    onWebSocketError: () => {
      if (onError) onError('Cannot connect to server');
    },
  });

  stompClient = client;
  client.activate();
}

/**
 * Send private message.
 * Destination: /app/private
 * Body: { recipientUsername, message }
 * Backend fills: senderUsername, timestamp, chatType
 * Backend echoes the saved MessageDto back to sender via /user/queue/messages
 */
export function sendPrivateMessage(recipientUsername, message) {
  if (stompClient && stompClient.connected) {
    stompClient.publish({
      destination: '/app/private',
      body: JSON.stringify({ recipientUsername, message }),
    });
  }
}

export function disconnect() {
  if (stompClient) {
    const client = stompClient;
    stompClient = null;
    client.deactivate();
  }
}

export function isConnected() {
  return stompClient !== null && stompClient.connected;
}
