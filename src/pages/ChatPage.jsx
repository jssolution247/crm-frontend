import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import socketService from '../services/socketService';
import useUser from '../user/useUser';
import api from '../api/axios';
import toast from 'react-hot-toast';

const ChatContainer = styled.div`
  display: flex;
  height: calc(100vh - 80px);
  background: #f8fafc;
`;

const Sidebar = styled.div`
  width: 300px;
  border-right: 1px solid rgba(163,230,53,0.25);
  background: white;
  display: flex;
  flex-direction: column;

  @media (max-width: 768px) {
    width: ${props => props.$showSidebar ? '100%' : '0'};
    position: absolute;
    z-index: 10;
    height: 100%;
  }
`;

const SidebarHeader = styled.div`
  padding: 16px;
  border-bottom: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 8px;
  font-size: 0.9rem;

  &:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132,204,22,0.1);
  }
`;

const UserList = styled.div`
  flex: 1;
  overflow-y: auto;
`;

const UserItem = styled.div`
  padding: 12px 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #f1f5f9;
  background: ${props => props.$active ? 'rgba(163,230,53,0.1)' : 'transparent'};
  transition: background 0.2s ease;

  &:hover {
    background: rgba(163,230,53,0.15);
  }
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #bef264, #86efac);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #14532d;
  position: relative;
`;

const OnlineIndicator = styled.div`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${props => props.$online ? '#22c55e' : '#94a3b8'};
  border: 2px solid white;
  position: absolute;
  bottom: 0;
  right: 0;
`;

const UserInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const UserName = styled.div`
  font-weight: 600;
  color: #0f172a;
  font-size: 0.95rem;
`;

const UserStatus = styled.div`
  font-size: 0.8rem;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UnreadBadge = styled.div`
  background: #ef4444;
  color: white;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 12px;
  min-width: 20px;
  text-align: center;
`;

const ChatArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
`;

const ChatHeader = styled.div`
  padding: 16px 20px;
  border-bottom: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ChatTitle = styled.h2`
  font-size: 1.1rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Message = styled.div`
  display: flex;
  flex-direction: column;
  align-items: ${props => props.$own ? 'flex-end' : 'flex-start'};
  max-width: 70%;
  align-self: ${props => props.$own ? 'flex-end' : 'flex-start'};
`;

const MessageBubble = styled.div`
  padding: 10px 14px;
  border-radius: 12px;
  background: ${props => props.$own
    ? 'linear-gradient(135deg, #bef264, #86efac)'
    : '#f1f5f9'};
  color: ${props => props.$own ? '#14532d' : '#0f172a'};
  word-wrap: break-word;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
`;

const MessageTime = styled.div`
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: 4px;
`;

const InputArea = styled.div`
  padding: 16px 20px;
  border-top: 1px solid rgba(163,230,53,0.25);
  display: flex;
  gap: 12px;
  align-items: center;
`;

const MessageInput = styled.input`
  flex: 1;
  padding: 10px 14px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 24px;
  font-size: 0.95rem;

  &:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132,204,22,0.1);
  }
`;

const SendButton = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 24px;
  background: linear-gradient(135deg, #bef264, #86efac);
  color: #14532d;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(132,204,22,0.3);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  text-align: center;
  padding: 40px;
`;

const TypingIndicator = styled.div`
  padding: 8px 16px;
  color: #64748b;
  font-size: 0.85rem;
  font-style: italic;
`;

function ChatPage() {
  const { currentUser } = useUser();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [unreadCounts, setUnreadCounts] = useState({});
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Fetch all users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/users');
        setUsers(res.data.filter(u => u._id !== currentUser?.id));
      } catch (err) {
        console.error('Failed to fetch users:', err);
        toast.error('Failed to load users');
      }
    };
    if (currentUser) {
      fetchUsers();
    }
  }, [currentUser]);

  // Socket event listeners
  useEffect(() => {
    if (!currentUser) return;

    const socket = socketService.getSocket();
    if (!socket) return;

    // Listen for new messages
    socket.on('chat:message', (data) => {
      if (data.from === selectedUser?._id || data.to === selectedUser?._id) {
        setMessages(prev => [...prev, data]);
        scrollToBottom();
      } else {
        // Increment unread count
        setUnreadCounts(prev => ({
          ...prev,
          [data.from]: (prev[data.from] || 0) + 1
        }));
      }
    });

    // Listen for typing indicators
    socket.on('chat:typing', (data) => {
      if (data.userId === selectedUser?._id) {
        setTypingUsers(prev => new Set(prev).add(data.userId));
        setTimeout(() => {
          setTypingUsers(prev => {
            const newSet = new Set(prev);
            newSet.delete(data.userId);
            return newSet;
          });
        }, 3000);
      }
    });

    // Listen for online status
    socket.on('user:online', (userId) => {
      setOnlineUsers(prev => new Set(prev).add(userId));
    });

    socket.on('user:offline', (userId) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    });

    return () => {
      socket.off('chat:message');
      socket.off('chat:typing');
      socket.off('user:online');
      socket.off('user:offline');
    };
  }, [currentUser, selectedUser]);

  // Load message history when user is selected
  useEffect(() => {
    if (!selectedUser) return;

    const loadMessages = async () => {
      try {
        const res = await api.get(`/messages/${selectedUser._id}`);
        setMessages(res.data);
        scrollToBottom();

        // Clear unread count
        setUnreadCounts(prev => {
          const newCounts = { ...prev };
          delete newCounts[selectedUser._id];
          return newCounts;
        });
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    };

    loadMessages();
  }, [selectedUser]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedUser) return;

    const messageData = {
      to: selectedUser._id,
      message: messageInput,
      timestamp: new Date().toISOString()
    };

    try {
      // Send via API
      await api.post('/messages', messageData);

      // Emit via socket for real-time delivery
      const socket = socketService.getSocket();
      socket?.emit('chat:message', messageData);

      // Add to local messages
      setMessages(prev => [...prev, {
        ...messageData,
        from: currentUser.id,
        _id: Date.now().toString()
      }]);

      setMessageInput('');
      scrollToBottom();
    } catch (err) {
      console.error('Failed to send message:', err);
      toast.error('Failed to send message');
    }
  };

  const handleTyping = () => {
    if (!selectedUser) return;

    const socket = socketService.getSocket();
    socket?.emit('chat:typing', { to: selectedUser._id });

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit('chat:stopTyping', { to: selectedUser._id });
    }, 1000);
  };

  const filteredUsers = users.filter(user =>
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <ChatContainer>
      <Sidebar>
        <SidebarHeader>
          <SearchInput
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </SidebarHeader>
        <UserList>
          {filteredUsers.map(user => (
            <UserItem
              key={user._id}
              $active={selectedUser?._id === user._id}
              onClick={() => setSelectedUser(user)}
            >
              <Avatar>
                {user.username?.charAt(0).toUpperCase()}
                <OnlineIndicator $online={onlineUsers.has(user._id)} />
              </Avatar>
              <UserInfo>
                <UserName>{user.username}</UserName>
                <UserStatus>
                  {onlineUsers.has(user._id) ? 'Online' : 'Offline'}
                </UserStatus>
              </UserInfo>
              {unreadCounts[user._id] > 0 && (
                <UnreadBadge>{unreadCounts[user._id]}</UnreadBadge>
              )}
            </UserItem>
          ))}
        </UserList>
      </Sidebar>

      <ChatArea>
        {selectedUser ? (
          <>
            <ChatHeader>
              <div>
                <ChatTitle>{selectedUser.username}</ChatTitle>
                <UserStatus>
                  {onlineUsers.has(selectedUser._id) ? '🟢 Online' : '⚫ Offline'}
                </UserStatus>
              </div>
            </ChatHeader>

            <MessagesContainer>
              {messages.map((msg, index) => (
                <Message key={msg._id || index} $own={msg.from === currentUser?.id}>
                  <MessageBubble $own={msg.from === currentUser?.id}>
                    {msg.message}
                  </MessageBubble>
                  <MessageTime>
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </MessageTime>
                </Message>
              ))}
              <div ref={messagesEndRef} />
            </MessagesContainer>

            {typingUsers.has(selectedUser._id) && (
              <TypingIndicator>{selectedUser.username} is typing...</TypingIndicator>
            )}

            <InputArea>
              <MessageInput
                type="text"
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => {
                  setMessageInput(e.target.value);
                  handleTyping();
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleSendMessage();
                  }
                }}
              />
              <SendButton onClick={handleSendMessage} disabled={!messageInput.trim()}>
                Send
              </SendButton>
            </InputArea>
          </>
        ) : (
          <EmptyState>
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>💬</div>
            <h3>Select a conversation</h3>
            <p>Choose a user from the sidebar to start chatting</p>
          </EmptyState>
        )}
      </ChatArea>
    </ChatContainer>
  );
}

export default ChatPage;