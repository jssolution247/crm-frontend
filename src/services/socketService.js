import { io } from 'socket.io-client';
import { store } from '../store';
import {
  appointmentUpdated,
  fetchAppointments
} from '../store/appointmentsSlice';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.currentUserId = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.pendingActions = [];
    this.pendingUserRooms = new Set();
    this.joinedUserRooms = new Set();
  }

  init(userId) {
    if (!userId) {
      console.warn('SocketService.init: No userId provided');
      return;
    }

    // If socket already exists for the SAME user, don't re-initialize
    if (this.socket && this.currentUserId === userId) {
      console.log('Socket already initialized for user:', userId);
      return;
    }

    // If socket exists for a DIFFERENT user, disconnect it first
    if (this.socket && this.currentUserId !== userId) {
      console.log(`Switching socket from user ${this.currentUserId} to ${userId}`);
      this.disconnect();
    }

    this.currentUserId = userId;

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    this.socket = io(SOCKET_URL, {
      auth: { userId },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
      pingTimeout: 60000,
      pingInterval: 25000
    });

    console.log(`Initializing socket connection to ${SOCKET_URL} with userId: ${userId}`);
    this.setupEventListeners();
  }

  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('🔌 Socket connected successfully with id:', this.socket.id);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.joinedUserRooms.clear();

      // Process pending actions
      this.processPendingActions();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      this.isConnected = false;

      // Attempt to reconnect if disconnected by server
      if (reason === 'io server disconnect') {
        this.reconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      this.isConnected = false;

      // Log more detailed error information
      if (error.type === 'TransportError') {
        console.error('🌐 Transport error - check network connectivity');
      } else if (error.message.includes('timeout')) {
        console.error('⏰ Connection timeout - server may be unreachable');
      }

      this.handleReconnect();
    });

    this.socket.on('connect_timeout', (timeout) => {
      console.error('⏰ Socket connection timeout:', timeout);
      this.isConnected = false;
      this.handleReconnect();
    });

    // Appointment updates
    this.socket.on('appointmentUpdated', (data) => {
      console.log('📡 Appointment updated:', data);
      store.dispatch(appointmentUpdated(data));

      // Refresh appointments in store
      const state = store.getState();
      const { userGroup } = state.users.currentUser || {};
      store.dispatch(fetchAppointments({ userGroup }));
    });

    // User status changes
    this.socket.on('userStatusChanged', (data) => {
      console.log('👤 User status changed:', data);
    });

    // BDM location updates
    this.socket.on('bdmLocationChanged', (data) => {
      console.log('📍 BDM location updated:', data);
    });

    // Task notifications
    this.socket.on('taskAssigned', (data) => {
      console.log('📋 Task assigned (in socketService):', data);
    });

    this.socket.on('taskUpdated', (data) => {
      console.log('🔄 Task updated (in socketService):', data);
    });
  }

  processPendingActions() {
    if (this.pendingActions.length > 0) {
      console.log(`Processing ${this.pendingActions.length} pending socket actions`);
      while (this.pendingActions.length > 0) {
        const action = this.pendingActions.shift();
        action();
      }
    }
  }

  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1), 10000);
      console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay}ms...`);

      setTimeout(() => {
        if (this.socket) {
          this.socket.connect();
        }
      }, delay);
    } else {
      console.error('❌ Maximum reconnection attempts reached');
    }
  }

  reconnect() {
    if (this.socket) {
      this.socket.connect();
    }
  }

  joinRoom(roomName) {
    if (this.socket && this.isConnected) {
      this.socket.emit('joinRoom', roomName);
      console.log(`🚪 Joined room: ${roomName}`);
    } else {
      this.pendingActions.push(() => this.joinRoom(roomName));
    }
  }

  joinUserRoom(userId) {
    if (!userId) return;

    if (this.socket && this.isConnected) {
      if (this.joinedUserRooms.has(userId)) {
        return;
      }
      console.log(`🚪 Joining user room: ${userId}`);
      this.socket.emit('joinUserRoom', userId);
      this.joinedUserRooms.add(userId);
    } else {
      if (this.pendingUserRooms.has(userId)) {
        return;
      }
      console.log(`⏳ Deferring join user room ${userId}: Socket not connected`);
      this.pendingUserRooms.add(userId);
      this.pendingActions.push(() => {
        this.pendingUserRooms.delete(userId);
        this.joinUserRoom(userId);
      });
    }
  }

  joinSession(sessionId) {
    if (!sessionId) return;

    if (this.socket && this.isConnected) {
      this.socket.emit('joinAsTrackee', { sessionId });
      console.log(`📍 Joined tracking session: ${sessionId}`);
    } else {
      this.pendingActions.push(() => this.joinSession(sessionId));
    }
  }

  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    } else {
      console.warn(`⏳ Deferring emit ${event}: Socket not connected`);
      this.pendingActions.push(() => this.emit(event, data));
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.currentUserId = null;
      this.pendingActions = [];
      this.pendingUserRooms.clear();
      this.joinedUserRooms.clear();
    }
  }

  // Appointment-specific methods
  emitAppointmentUpdate(data) {
    this.emit('appointmentUpdated', data);
  }

  emitLocationUpdate(data) {
    this.emit('bdmLocationUpdate', data);
  }

  emitUserActivity(userId) {
    this.emit('userActivity', { userId });
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService;
