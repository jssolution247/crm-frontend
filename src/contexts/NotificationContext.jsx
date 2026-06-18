import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import { sipService } from '../services/sip/sipService';

const NotificationContext = createContext();

const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingCallPopup, setIncomingCallPopup] = useState({ visible: false, caller: null, accept: null, reject: null });
  const { currentUser } = useSelector(state => state.users);
  const socket = socketService.socket;

  // Test notification on mount (for debugging purposes)
  useEffect(() => {
    // This is just for testing - you can remove this in production
    const timer = setTimeout(() => {
      if (notifications.length === 0) {
        console.log('Adding test notification');
        addNotification({
          id: Date.now(),
          type: 'task_assigned',
          title: 'System Test',
          message: 'Notification system is working correctly',
          timestamp: new Date(),
          read: false,
          taskId: 'test-123',
          assignedBy: 'System'
        });
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [notifications.length]);

  // Setup socket listeners when currentUser changes
  useEffect(() => {
    console.log('NotificationContext useEffect triggered', { currentUser: currentUser?.id, socket: !!socket });
    if (!currentUser?.id || !socket) {
      console.log('Early return from NotificationContext useEffect - missing currentUser or socket');
      return;
    }

    // Wait for socket to be connected before setting up listeners
    const setupListeners = () => {
      console.log('Setting up socket listeners for user', currentUser.id);

      // Listen for task assignment notifications
      const handleTaskAssigned = (notification) => {
        console.log('Received taskAssigned notification:', notification);
        if (notification.assigneeId === currentUser.id) {
          addNotification({
            id: Date.now(),
            type: 'task_assigned',
            title: 'New Task Assigned',
            message: `You have been assigned a new task: "${notification.taskTitle}"`,
            timestamp: new Date(),
            read: false,
            taskId: notification.taskId,
            assignedBy: notification.assignedBy
          });
        }
      };

      // Listen for task updates
      const handleTaskUpdated = (notification) => {
        console.log('Received taskUpdated notification:', notification);
        if (notification.assigneeId === currentUser.id) {
          addNotification({
            id: Date.now(),
            type: 'task_updated',
            title: 'Task Updated',
            message: `Task "${notification.taskTitle}" has been updated`,
            timestamp: new Date(),
            read: false,
            taskId: notification.taskId,
            updatedBy: notification.updatedBy
          });
        }
      };

      socket.on('taskAssigned', handleTaskAssigned);
      socket.on('taskUpdated', handleTaskUpdated);

      // Join user room for targeted notifications
      socket.emit('joinUserRoom', currentUser.id);
      console.log(`Joined user room for user ${currentUser.id}`);

      // Cleanup listeners
      return () => {
        console.log('Cleaning up socket listeners for user', currentUser.id);
        socket.off('taskAssigned', handleTaskAssigned);
        socket.off('taskUpdated', handleTaskUpdated);
      };
    };

    // If socket is already connected, set up listeners immediately
    if (socket.connected) {
      console.log('Socket already connected, setting up listeners immediately');
      return setupListeners();
    } else {
      console.log('Socket not connected, waiting for connection');
      // Wait for connection before setting up listeners
      socket.once('connect', setupListeners);

      // Return cleanup function for the connect listener
      return () => {
        console.log('Cleaning up connect listener');
        socket.off('connect', setupListeners);
      };
    }
  }, [currentUser?.id, socket]);

  // Hook SIP incoming calls into the notification system (popup)
  useEffect(() => {
    const handleIncoming = (caller, invitation) => {
      setIncomingCallPopup({
        visible: true,
        caller,
        accept: () => sipService.answerCall(),
        reject: () => sipService.rejectCall(),
      });
    };

    const handleCancelled = () => {
      setIncomingCallPopup(prev => ({ ...prev, visible: false }));
    };

    sipService.addListener('incomingCall', handleIncoming);
    sipService.addListener('incomingCallCancelled', handleCancelled);

    return () => {
      sipService.removeListener('incomingCall', handleIncoming);
      sipService.removeListener('incomingCallCancelled', handleCancelled);
    };
  }, []);

  const addNotification = (notification) => {
    console.log('Adding notification:', notification);
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);

    // Show browser notification if permission granted
    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico'
      });
    }
  };

  const markAsRead = (notificationId) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId
          ? { ...notif, read: true }
          : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, read: true }))
    );
    setUnreadCount(0);
  };

  const clearNotification = (notificationId) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === notificationId);
      if (notification && !notification.read) {
        setUnreadCount(count => Math.max(0, count - 1));
      }
      return prev.filter(notif => notif.id !== notificationId);
    });
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  // Request notification permission on mount
  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const value = {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
    incomingCallPopup,
    setIncomingCallPopup
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

// Custom hook - exported after the provider component
const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Export both components
export { NotificationProvider, useNotifications };