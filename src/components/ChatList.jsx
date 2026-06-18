import React, { useState, useEffect } from 'react';
import useUser from '../user/useUser';
import { useChat } from '../contexts/ChatContext';
import ChatWidget from './ChatWidget';
import api from '../api/axios';
import styled from 'styled-components';
import { FiSearch } from 'react-icons/fi';

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid rgba(163,230,53,0.25);
  background: rgba(255,255,255,0.75);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 12px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(163,230,53,0.25);
`;

const Title = styled.h5`
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const SearchWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  margin: 10px 12px;
  border: 1px solid rgba(163,230,53,0.25);
  border-radius: 10px;
  background: #ffffff;
`;

const SearchInput = styled.input`
  border: 0;
  outline: 0;
  width: 100%;
  font-size: 0.9rem;
  color: #0b1220;
  background: transparent;
`;

const List = styled.div`
  overflow: auto;
  padding: 6px 8px 10px;
  height: 100%;
`;

const Item = styled.div`
  display: grid;
  grid-template-columns: 40px 1fr auto;
  gap: 10px;
  align-items: center;
  padding: 10px 10px;
  margin: 6px 4px;
  border: 1px solid rgba(163,230,53,0.2);
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(132,204,22,0.08);
  cursor: pointer;
  transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease;
  &:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(132,204,22,0.16); background: #fcfffa; }
  &.active { outline: 2px solid rgba(34,197,94,0.4); }
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: 800;
  color: #0b1220;
  background: linear-gradient(135deg, #bef264, #86efac);
  box-shadow: inset 0 0 0 1px rgba(163,230,53,0.4);
`;

const Info = styled.div`
  min-width: 0;
`;

const NameRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Name = styled.div`
  font-weight: 700;
  color: #0b1220;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Role = styled.span`
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.7rem;
  color: #0b1220;
  background: #eaffd6;
  border: 1px solid rgba(163,230,53,0.35);
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const StatusDot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${p => (p.online ? '#22c55e' : '#94a3b8')};
  box-shadow: 0 0 0 2px #ffffff;
`;

const Unread = styled.span`
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: 800;
  color: #fff;
  background: #ef4444;
`;

const ChatList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { currentUser } = useUser();
  const { unreadCounts } = useChat();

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
    setSelectedUser(user);
  };

  const closeChat = () => {
    setSelectedUser(null);
  };

  if (loading) {
    return (
      <Panel>
        <Header>
          <Title>Messages</Title>
        </Header>
        <div className="text-center p-4">
          <div className="spinner-border text-success" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </Panel>
    );
  }

  return (
    <Panel>
      <Header>
        <Title>Messages</Title>
        {unreadCounts.total > 0 && (
          <Unread>{unreadCounts.total > 99 ? '99+' : unreadCounts.total}</Unread>
        )}
      </Header>

      <SearchWrap>
        <FiSearch size={18} color="#64748b" />
        <SearchInput
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </SearchWrap>

      <List>
        {filteredUsers.length > 0 ? (
          filteredUsers.map(user => (
            <Item
              key={user._id}
              className={selectedUser?._id === user._id ? 'active' : ''}
              onClick={() => handleUserSelect(user)}
            >
              <Avatar>
                {user.name ? user.name.charAt(0).toUpperCase() : user.username.charAt(0).toUpperCase()}
              </Avatar>
              <Info>
                <NameRow>
                  <Name title={user.name || user.username}>{user.name || user.username}</Name>
                  <Role>{user.userGroup}</Role>
                </NameRow>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {user.email || user.username}
                </div>
              </Info>
              <Meta>
                <StatusDot online={user.loginStatus === 'active'} />
                {user.unreadCount > 0 && <Unread>{user.unreadCount}</Unread>}
              </Meta>
            </Item>
          ))
        ) : (
          <div className="text-center p-4 text-muted">No users found</div>
        )}
      </List>

      {selectedUser && (
        <ChatWidget 
          recipient={selectedUser} 
          onClose={closeChat}
        />
      )}
    </Panel>
  );
};

export default ChatList;