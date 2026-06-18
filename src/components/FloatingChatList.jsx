import React, { useState, useEffect } from 'react';
import useUser from '../user/useUser';
import api from '../api/axios';
import './FloatingChatList.css';

const FloatingChatList = ({ onUserSelect, onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { currentUser } = useUser();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/users');
        // Filter out current user and deleted users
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

  const handleUserSelect = (user) => {
    onUserSelect(user);
  };

  if (loading) {
    return (
      <div className="floating-chat-list">
        <div className="chat-list-header">
          <h5>Select User</h5>
          <button className="btn btn-sm btn-outline-light" onClick={onClose}>×</button>
        </div>
        <div className="text-center p-4">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="floating-chat-list">
      <div className="chat-list-header">
        <h5>Select User</h5>
        <button className="btn btn-sm btn-outline-light" onClick={onClose}>×</button>
      </div>
      
      <div className="chat-search">
        <input
          type="text"
          className="form-control"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      <div className="chat-user-list">
        {filteredUsers.length > 0 ? (
          filteredUsers.map(user => (
            <div 
              key={user._id} 
              className="chat-user-item"
              onClick={() => handleUserSelect(user)}
            >
              <div className="user-avatar">
                {user.name ? user.name.charAt(0).toUpperCase() : user.username.charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <div className="user-name">{user.name || user.username}</div>
                <div className="user-role">{user.userGroup}</div>
              </div>
              <div className="user-status">
                <span className={`status-indicator ${user.loginStatus === 'active' ? 'online' : 'offline'}`}></span>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center p-4 text-muted">
            No users found
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingChatList;