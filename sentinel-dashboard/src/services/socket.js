import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export class SocketManager {
  constructor() {
    this.socket = null;
  }

  connect(token) {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  subscribeToExam(testId, teacherId) {
    if (this.socket) {
      this.socket.emit('subscribe-to-exam', { testId, teacherId });
    }
  }

  joinExam(sessionId, studentId) {
    if (this.socket) {
      this.socket.emit('join-exam', { sessionId, studentId });
    }
  }

  logEvent(eventType, severity, details, metadata) {
    if (this.socket) {
      this.socket.emit('log-event', { eventType, severity, details, metadata });
    }
  }

  sendHeartbeat() {
    if (this.socket) {
      this.socket.emit('heartbeat', {});
    }
  }

  onActivityUpdate(callback) {
    if (this.socket) {
      this.socket.on('activity-update', callback);
    }
  }

  onStudentConnected(callback) {
    if (this.socket) {
      this.socket.on('student-connected', callback);
    }
  }

  onStudentDisconnected(callback) {
    if (this.socket) {
      this.socket.on('student-disconnected', callback);
    }
  }

  onSessionData(callback) {
    if (this.socket) {
      this.socket.on('session-data', callback);
    }
  }

  requestSessionData(sessionId) {
    if (this.socket) {
      this.socket.emit('request-session-data', { sessionId });
    }
  }

  removeEventListener(event) {
    if (this.socket) {
      this.socket.off(event);
    }
  }
}

export const socketManager = new SocketManager();
