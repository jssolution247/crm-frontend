import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import socketService from '../services/socketService';
import api from '../api/axios';
import { useSelector } from 'react-redux';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const [conversations, setConversations] = useState({});
  const [activeConversation, setActiveConversation] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { currentUser } = useSelector(state => state.users);

  // Fetch unread message count
  const fetchUnreadCount = useCallback(async () => {
    if (!currentUser) return;

    try {
      const response = await api.get('/messages/unread-count');
      setUnreadCounts(prev => ({
        ...prev,
        total: response.data.unreadCount || 0
      }));
    } catch (err) {
      // Silently fail - this is not critical functionality
      // The endpoint might not exist yet or auth might be failing
      console.warn('Could not fetch unread count:', err.message);
      // Set to 0 to prevent undefined errors
      setUnreadCounts(prev => ({
        ...prev,
        total: 0
      }));
    }
  }, [currentUser]);

  // Load conversation with a user
  const loadConversation = useCallback(async (userId) => {
    if (!currentUser || !userId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/messages/conversation/${userId}`);
      setConversations(prev => ({
        ...prev,
        [userId]: response.data
      }));

      // Mark messages as read
      await api.put(`/messages/read/${userId}`);
      fetchUnreadCount();
    } catch (err) {
      setError('Failed to load conversation');
      console.error('Error loading conversation:', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser, fetchUnreadCount]);

  // Send a message
  const sendMessage = useCallback(async (recipientId, content, file = null) => {
    if (!currentUser) return;
    if (!content && !file) return;

    try {
      let response;

      if (file) {
        const formData = new FormData();
        formData.append('recipientId', recipientId);
        formData.append('content', content || '');
        formData.append('file', file);

        // Let axios set the Content-Type to multipart/form-data with boundary
        response = await api.post('/messages/send', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      } else {
        response = await api.post('/messages/send', {
          recipientId,
          content
        });
      }

      // Add message to conversation only after successful server response
      // This prevents duplication since the server will broadcast the message back
      const message = response.data;

      setConversations(prev => {
        const conversation = prev[recipientId] || [];
        // Check if message already exists to prevent duplication
        const messageExists = conversation.some(msg => msg._id === message._id);
        if (messageExists) {
          return prev; // Message already exists, don't add it again
        }
        return {
          ...prev,
          [recipientId]: [...conversation, message]
        };
      });

      return message;
    } catch (err) {
      setError('Failed to send message');
      console.error('Error sending message:', err);
      throw err;
    }
  }, [currentUser]);

  // Handle new incoming messages
  useEffect(() => {
    if (!currentUser || !socketService.socket) return;

    const handleNewMessage = (message) => {
      // Add message to the appropriate conversation
      setConversations(prev => {
        const senderId = message.sender._id || message.sender;
        const conversation = prev[senderId] || [];

        // Check if message already exists to prevent duplication
        const messageExists = conversation.some(msg => msg._id === message._id);
        if (messageExists) {
          return prev; // Message already exists, don't add it again
        }

        return {
          ...prev,
          [senderId]: [...conversation, message]
        };
      });

      // Update unread counts
      fetchUnreadCount();
    };

    const handleMessageSent = (message) => {
      // This confirms the message was sent successfully
      console.log('Message sent confirmation:', message);
    };

    const handleMessageError = (error) => {
      setError(error.error || 'Message delivery failed');
    };

    // Set up socket listeners
    socketService.socket.on('newMessage', handleNewMessage);
    socketService.socket.on('messageSent', handleMessageSent);
    socketService.socket.on('messageError', handleMessageError);

    // Clean up listeners
    return () => {
      if (socketService.socket) {
        socketService.socket.off('newMessage', handleNewMessage);
        socketService.socket.off('messageSent', handleMessageSent);
        socketService.socket.off('messageError', handleMessageError);
      }
    };
  }, [currentUser, fetchUnreadCount]);

  // Join user room for real-time messaging
  useEffect(() => {
    if (currentUser?.id && socketService.socket) {
      socketService.joinUserRoom(currentUser.id);
      fetchUnreadCount();
    }
  }, [currentUser, fetchUnreadCount]);

  const value = {
    conversations,
    activeConversation,
    setActiveConversation,
    unreadCounts,
    loading,
    error,
    loadConversation,
    sendMessage,
    fetchUnreadCount
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};