import React, { useState } from 'react';
import { FaComments } from 'react-icons/fa';
import WhatsAppLayout from './WhatsAppLayout';
import useUser from '../user/useUser';
import './FloatingChatButton.css';

const FloatingChatButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { currentUser } = useUser();

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  const closeChat = () => {
    setIsOpen(false);
  };

  // Don't show chat button if user is not logged in
  if (!currentUser) {
    return null;
  }

  return (
    <>
      <div className="floating-chat-button" onClick={toggleChat}>
        <FaComments size={24} />
      </div>
      
      {isOpen && (
        <div className="floating-chat-overlay" onClick={closeChat}>
          <div className="floating-chat-container" onClick={e => e.stopPropagation()}>
            <WhatsAppLayout onClose={closeChat} />
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingChatButton;