import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../contexts/ChatContext';
import useUser from '../user/useUser';
import api from '../api/axios';
import { format } from 'date-fns';
import { Paperclip, Send, Image as ImageIcon, FileText, X } from 'lucide-react';
import './WhatsAppLayout.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const WhatsAppLayout = ({ onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const { currentUser } = useUser();
  const { conversations, loadConversation } = useChat();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users');
        const filteredUsers = response.data.filter(
          user => user._id !== currentUser?.id && !user.deleted
        );
        setUsers(filteredUsers);
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchUsers();
    }
  }, [currentUser]);

  const filteredUsers = users.filter(user =>
    (user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    user._id !== currentUser?.id
  );

  const usersWithLastMessage = filteredUsers.map(user => {
    const conversation = conversations[user._id] || [];
    const lastMessage = conversation.length > 0 ? conversation[conversation.length - 1] : null;

    return {
      ...user,
      lastMessage: lastMessage ? (lastMessage.messageType === 'image' ? '📷 Photo' : lastMessage.messageType === 'file' ? '📄 File' : lastMessage.content) : '',
      lastMessageTime: lastMessage ? lastMessage.timestamp : null,
      unreadCount: conversation.filter(msg => !msg.read && msg.sender._id !== currentUser?.id).length
    };
  });

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    loadConversation(user._id);
  };

  const getInitials = (name, username) => {
    const displayName = name || username;
    return displayName.charAt(0).toUpperCase();
  };

  return (
    <div className="whatsapp-layout">
      {/* User List Panel */}
      <div className={`user-list-panel ${selectedUser ? 'd-none d-md-flex' : 'd-flex'}`}>
        <div className="chat-header">
          <div className="d-flex align-items-center gap-3">
            <div className="user-avatar-header" style={{ width: 40, height: 40, margin: 0 }}>
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'ME'}
            </div>
            <span style={{ fontWeight: 600 }}>Chats</span>
          </div>
          <button className="btn btn-icon" onClick={onClose} title="Close Chat">
            <X size={20} />
          </button>
        </div>

        <div className="chat-search">
          <input
            type="text"
            placeholder="Search or start new chat"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="user-list">
          {loading ? (
            <div className="text-center p-4">Loading...</div>
          ) : usersWithLastMessage.length > 0 ? (
            usersWithLastMessage.map(user => (
              <div
                key={user._id}
                className={`user-item ${selectedUser?._id === user._id ? 'active' : ''}`}
                onClick={() => handleUserSelect(user)}
              >
                <div className="user-avatar">
                  {getInitials(user.name, user.username)}
                </div>
                <div className="user-info">
                  <div className="d-flex justify-content-between align-items-baseline">
                    <div className="user-name">{user.name || user.username}</div>
                    {user.lastMessageTime && (
                      <div className="message-time">
                        {format(new Date(user.lastMessageTime), 'h:mm a')}
                      </div>
                    )}
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <div className="last-message">
                      {user.lastMessage}
                    </div>
                    {user.unreadCount > 0 && (
                      <span className="unread-badge">{user.unreadCount}</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center p-4 text-muted">No contacts found</div>
          )}
        </div>
      </div>

      {/* Chat Panel */}
      <div className={`chat-panel ${selectedUser ? 'active' : ''}`}>
        {selectedUser ? (
          <ChatWindow user={selectedUser} onBack={() => setSelectedUser(null)} />
        ) : (
          <div className="chat-placeholder d-none d-md-flex">
            <div className="placeholder-content">
              <div style={{ fontSize: '3rem', marginBottom: '15px' }}>👋</div>
              <h4 style={{ fontWeight: 600, color: '#14532d' }}>Team Chat</h4>
              <p style={{ color: '#64748b' }}>Select a team member to start chatting.</p>
            </div>
          </div>
        )}
      </div >
    </div >
  );
};

const ChatWindow = ({ user, onBack }) => {
  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const { conversations, sendMessage } = useChat();
  const { currentUser } = useUser();
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const conversation = conversations[user._id] || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation, preview]);

  const handleFileSelect = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      // Create preview for images
      if (selected.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result);
        };
        reader.readAsDataURL(selected);
      } else {
        setPreview(null); // No preview for non-images
      }
    }
  };

  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!message.trim() && !file) || isSending) return;

    setIsSending(true);

    try {
      await sendMessage(user._id, message.trim(), file);
      // Success
      setMessage('');
      setFile(null);
      setPreview(null);
    } catch (error) {
      console.error('Failed to send message:', error);
      alert("Failed to send. Please try again.");
    } finally {
      setIsSending(false);
      // Ensure preview is cleared even if something weird happens, 
      // but only if we want to reset. If error, maybe keep?
      // User complaint is "stuck", so let's FORCE clear for now until we have better retry logic.
      setFile(null);
      setPreview(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const getMediaUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    // Remove leading slash if present in path, avoid double slash with base url
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${API_BASE_URL}/${cleanPath}`;
  };

  return (
    <div className="chat-window">
      <div className="chat-header">
        <button className="btn btn-icon d-md-none me-2" onClick={onBack}>
          ←
        </button>
        <div className="user-avatar-header">
          {user.name ? user.name.charAt(0).toUpperCase() : user.username.charAt(0).toUpperCase()}
        </div>
        <div className="user-info-header">
          <div className="user-name-header">{user.name || user.username}</div>
          <div className="user-status">{user.email || 'Online'}</div>
        </div>
      </div>

      <div className="chat-messages">
        {conversation.map((msg, index) => {
          const isSent = msg.sender._id === currentUser?.id || msg.sender === currentUser?.id;
          return (
            <div key={msg._id || index} className={`message ${isSent ? 'sent' : 'received'}`}>
              <div className="message-content">
                {/* Media Display */}
                {msg.mediaUrl && (
                  msg.messageType === 'image' ? (
                    <img
                      src={getMediaUrl(msg.mediaUrl)}
                      alt="Shared media"
                      className="message-image"
                      onClick={() => window.open(getMediaUrl(msg.mediaUrl), '_blank')}
                    />
                  ) : (
                    <a href={getMediaUrl(msg.mediaUrl)} target="_blank" rel="noopener noreferrer" className="message-file text-decoration-none">
                      <FileText size={20} className="text-muted" />
                      <span className="text-dark text-truncate" style={{ maxWidth: 150 }}>{msg.fileName || 'Attachment'}</span>
                    </a>
                  )
                )}

                {/* Text Content */}
                {msg.content && msg.content !== (msg.fileName || 'Sent a file') && (
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                )}

                <div className="message-time-bubble">
                  {format(new Date(msg.timestamp), 'h:mm a')}
                </div>
              </div>
            </div>
          );
        })}
        {isSending && preview && (
          <div className="message sent">
            <div className="message-content">
              <img src={preview} alt="Preview" className="message-image" style={{ opacity: 0.7 }} />
              <div className="message-time-bubble">Sending...</div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form className="chat-input" onSubmit={handleSendMessage}>
        <div className="d-flex align-items-center">
          <button type="button" className="btn-icon" onClick={() => fileInputRef.current.click()} title="Attach File">
            <Paperclip size={20} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
        </div>

        {file && (
          <div className="d-flex align-items-center bg-white px-2 py-1 rounded border">
            <span className="small text-truncate" style={{ maxWidth: 100 }}>{file.name}</span>
            <button type="button" className="btn btn-sm btn-link text-danger p-0 ms-2" onClick={() => { setFile(null); setPreview(null); }}>
              <X size={14} />
            </button>
          </div>
        )}

        <input
          type="text"
          placeholder="Type a message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className="btn-send" disabled={!message.trim() && !file}>
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default WhatsAppLayout;