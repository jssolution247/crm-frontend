import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../contexts/ChatContext';
import useUser from '../user/useUser';
import { format } from 'date-fns';
import './ChatWidget.css';

const ChatWidget = ({ recipient, onClose }) => {
  const [message, setMessage] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const messagesEndRef = useRef(null);
  const { conversations, sendMessage, loadConversation } = useChat();
  const { currentUser } = useUser();
  
  // If no recipient is provided, show a user selection screen or empty state
  const conversation = recipient ? conversations[recipient._id] || [] : [];
  
  // Load conversation when recipient changes
  useEffect(() => {
    if (recipient?._id) {
      loadConversation(recipient._id);
    }
  }, [recipient, loadConversation]);
  
  // Scroll to bottom of messages
  useEffect(() => {
    scrollToBottom();
  }, [conversation]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !recipient?._id) return;
    
    try {
      await sendMessage(recipient._id, message.trim());
      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };
  
  const toggleChat = () => {
    setIsOpen(!isOpen);
  };
  
  // If no recipient, show a message to select a user
  if (!recipient) {
    return (
      <div className={`chat-widget ${isOpen ? 'open' : 'closed'}`}>
        <div className="chat-header">
          <div className="chat-header-info">
            <h5>Chat</h5>
            <small>Select a user to start chatting</small>
          </div>
          <div className="chat-header-actions">
            <button className="btn btn-sm btn-outline-light me-2" onClick={toggleChat}>
              {isOpen ? '−' : '+'}
            </button>
            <button className="btn btn-sm btn-outline-light" onClick={onClose}>
              ×
            </button>
          </div>
        </div>
        
        {isOpen && (
          <div className="chat-messages">
            <div className="text-center p-4 text-muted">
              <p>Select a user from the chat list to start messaging</p>
            </div>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <div className={`chat-widget ${isOpen ? 'open' : 'closed'}`}>
      <div className="chat-header">
        <div className="chat-header-info">
          <h5>{recipient.name || recipient.username}</h5>
          <small>Online</small>
        </div>
        <div className="chat-header-actions">
          <button className="btn btn-sm btn-outline-light me-2" onClick={toggleChat}>
            {isOpen ? '−' : '+'}
          </button>
          <button className="btn btn-sm btn-outline-light" onClick={onClose}>
            ×
          </button>
        </div>
      </div>
      
      {isOpen && (
        <>
          <div className="chat-messages">
            {conversation.map((msg) => (
              <div
                key={msg._id}
                className={`message ${msg.sender._id === currentUser?.id ? 'sent' : 'received'}`}
              >
                <div className="message-content">
                  {msg.content}
                  <div className="message-time">
                    {format(new Date(msg.timestamp), 'HH:mm')}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          
          <form className="chat-input" onSubmit={handleSendMessage}>
            <input
              type="text"
              className="form-control"
              placeholder="Type a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={!message.trim()}
            >
              Send
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default ChatWidget;