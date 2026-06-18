import React, { useEffect, useContext, useState, useRef } from "react";
import { useSelector } from "react-redux";
import { Card, Row, Col, Container, Modal, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import useUser from "../user/useUser";
import api from "../api/axios";
import AssignLeadsForm from "../user/AssignLeadsForm";


const statusIcons = {
  "active": "🟢",
  "inactive": "🔴",
  "Idle": "🟡",
  "Ringing": "📞",
  "Speaking": "🗣️",
  "Break": "🍵",
  "Lunch": "🍽️",
  "Meeting": "👥",
  "Query": "❓",
  "Logged Out": "🔴",
  "Force Log Out": "🟣",
  "Press Release": "📰",
};

const Monitoring = () => {
  const { currentUser } = useSelector(state => state.users);
  const { users: originalUsers, socket, refreshUsers } = useUser();
  const [users, setUsers] = useState(originalUsers);
  const [callStats, setCallStats] = useState({});
  const navigate = useNavigate();

  // Fetch live call statistics for today
  const fetchCallStats = async () => {
    try {
      const res = await api.get('/calls/daily-stats');
      setCallStats(res.data);
    } catch (err) {
      console.error('Failed to fetch call stats for monitoring:', err);
    }
  };

  // Function to determine user status based on last update time (within 5 minutes = active)
  const getUserStatus = (user) => {
    // For BDM users, check based on last location update
    if (user.userGroup === 'bdm' && user.lastUpdate) {
      const lastUpdate = new Date(user.lastUpdate).getTime();
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;

      // If last update was within 5 minutes, mark as active
      return (now - lastUpdate) <= fiveMinutes ? 'active' : 'inactive';
    }

    // For other users, check login status
    return user.loginStatus || 'inactive';
  };

  // Function to get status display text
  const getStatusText = (user) => {
    const status = getUserStatus(user);

    if (user.userGroup === 'bdm') {
      return status === 'active' ? 'Active' : 'Inactive';
    }

    // Map loginStatus to more user-friendly text
    const statusMap = {
      'active': 'Active',
      'inactive': 'Inactive',
      'Idle': 'Idle',
      'Ringing': 'Ringing',
      'Speaking': 'Speaking',
      'Break': 'Break',
      'Lunch': 'Lunch',
      'Meeting': 'Meeting',
      'Query': 'Query',
      'Logged Out': 'Logged Out',
      'Force Log Out': 'Force Log Out',
      'Press Release': 'Press Release'
    };

    return statusMap[user.loginStatus] || user.loginStatus || 'Inactive';
  };

  // Function to get status icon
  const getStatusIcon = (user) => {
    const status = getUserStatus(user);
    return statusIcons[status] || "❔";
  };

  // Function to determine if user is active (logged in)
  const isUserActive = (user) => {
    const status = getUserStatus(user);
    return status === 'active';
  };

  // Update users when original users change
  useEffect(() => {
    setUsers(originalUsers);
  }, [originalUsers]);

  // Initial fetch if users are empty
  const hasFetched = useRef(false);
  useEffect(() => {
    if (originalUsers.length === 0 && !hasFetched.current) {
      if (typeof refreshUsers === 'function') {
        refreshUsers();
        hasFetched.current = true;
      }
    }
    // Always fetch call stats on mount
    fetchCallStats();
  }, [refreshUsers, originalUsers.length]);

  // Listen for real-time user status updates
  useEffect(() => {
    if (!socket) return;

    const handleUserStatusChange = (data) => {
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === data.userId ? { ...user, loginStatus: data.status } : user
        )
      );
    };

    const handleBdmLocationChange = (data) => {
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === data.userId ? { ...user, lastUpdate: new Date().toISOString() } : user
        )
      );
    };

    socket.on('userStatusChanged', handleUserStatusChange);
    socket.on('bdmLocationChanged', handleBdmLocationChange);

    // Listen for call log updates to refresh stats
    socket.on('callLogAdded', fetchCallStats);
    socket.on('callLogUpdated', fetchCallStats);

    return () => {
      socket.off('userStatusChanged', handleUserStatusChange);
      socket.off('bdmLocationChanged', handleBdmLocationChange);
      socket.off('callLogAdded', fetchCallStats);
      socket.off('callLogUpdated', fetchCallStats);
    };
  }, [socket]);

  // Filter out admin users and group remaining users by role
  const filteredUsers = users.filter(user => {
    if (user.userGroup === 'admin') return false;
    // If the current user is a Telecallers TL, they should only see Telecallers (userGroup === 'user')
    if (currentUser?.userGroup === 'telecaller-tl') {
      return user.userGroup === 'user';
    }
    return true;
  });

  const groupedUsers = filteredUsers.reduce((groups, user) => {
    let role = user.userGroup || 'unknown';
    // Normalize role names
    if (role.toLowerCase().trim().replace('-', ' ') === 'telecaller tl') {
      role = 'telecaller-tl';
    }
    
    if (!groups[role]) {
      groups[role] = [];
    }
    groups[role].push(user);
    return groups;
  }, {});

  // Helper to render cards for a group
  const renderGroup = (role, usersInRole) => {
    if (usersInRole.length === 0) return null;

    // Map role names to display names
    const roleDisplayNames = {
      'user': 'Telecallers',
      'bdm': 'BDMs',
      'teamleader': 'Team Leaders',
      'telecaller-tl': 'Telecallers TL',
      'customer-support': 'Customer Support',
      'tech-team': 'Tech Team'
    };

    const displayName = roleDisplayNames[role] || `${role.charAt(0).toUpperCase() + role.slice(1)} Users`;

    return (
      <div className="mb-5">
        <div className="d-flex align-items-center mb-4 gap-3">
          <h3 className="mb-0 fw-bold" style={{ color: '#4c2882' }}>{displayName}</h3>
          <span className="badge rounded-pill bg-light text-dark border">{usersInRole.length}</span>
        </div>
        <Row xs={1} sm={2} md={3} lg={4} className="g-4">
          {usersInRole.map((user, idx) => {
            const status = getUserStatus(user);
            const displayStatus = getStatusText(user);
            const sipExtension = user.sipExtension || user.sip_extension || '';
            const uid = user.id || user._id;
            const stats = callStats[uid] || { inboundCount: 0, outboundCount: 0, totalCalls: 0, totalDuration: 0, avgDuration: 0 };

            // Format duration in seconds to mm:ss
            const formatDuration = (seconds) => {
              const m = Math.floor(seconds / 60);
              const s = Math.floor(seconds % 60);
              return `${m}m ${s}s`;
            };

            const isTL = role === 'telecaller-tl';

            return (
              <Col key={uid || idx}>
                <Card
                  className={`h-100 border-0 shadow-sm ${isTL ? 'position-relative' : ''}`}
                  style={{ 
                    borderRadius: '12px',
                    border: isTL ? '2px solid #7e22ce' : 'none',
                    boxShadow: isTL ? '0 10px 15px -3px rgba(126, 34, 206, 0.2)' : '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {isTL && (
                    <div style={{
                      position: 'absolute',
                      top: '-12px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: '#7e22ce',
                      color: 'white',
                      padding: '2px 12px',
                      borderRadius: '20px',
                      fontSize: '0.65rem',
                      fontWeight: '800',
                      letterSpacing: '0.5px',
                      zIndex: 1,
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }}>
                      TEAM LEADER
                    </div>
                  )}
                  <Card.Body className="d-flex flex-column p-4">
                    {/* Top Row: User Status indicator & "Active/Inactive" tag */}
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div className="d-flex align-items-center justify-content-center"
                        style={{
                          width: '40px', height: '40px',
                          borderRadius: '8px',
                          backgroundColor: '#f8f9fa',
                          border: '1px solid #e9ecef',
                          fontSize: '1.2rem'
                        }}>
                        {getStatusIcon(user)}
                      </div>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '4px 8px',
                          borderRadius: '4px',
                          background: status === 'active' ? '#e8f5e9' : '#ffebee',
                          color: status === 'active' ? '#2e7d32' : '#c62828'
                        }}
                      >
                        {displayStatus}
                      </span>
                    </div>

                    {/* Username & Extension */}
                    <div className="text-center mb-1">
                      <h5 className="fw-bold mb-1 text-dark" style={{ fontSize: '1.1rem' }}>
                        {user.username || user.name || "N/A"}
                      </h5>
                    </div>

                    {/* ID & Extension Badge */}
                    <div className="d-flex justify-content-center align-items-center gap-2 mb-3 text-muted" style={{ fontSize: '0.85rem' }}>
                      <span>ID: {(user.userid || uid || "N/A").substring(0, 8)}...</span>
                      {sipExtension && (
                        <span className="badge bg-info text-white rounded-pill px-2 py-1" style={{ fontSize: '0.75rem' }}>
                          Ext: {sipExtension}
                        </span>
                      )}
                    </div>

                    {/* Show live call stats ONLY for Telecallers, BDMs, & Telecaller TLs */}
                    {(role === 'user' || role === 'bdm' || role === 'telecaller-tl') ? (
                      <>
                        {/* In / Out Badges */}
                        <div className="d-flex justify-content-center gap-2 mb-4">
                          <div className="badge rounded-pill text-dark d-flex align-items-center gap-1" style={{ backgroundColor: '#e8f5e9', padding: '6px 12px' }}>
                            <i className="fas fa-arrow-down text-success" style={{ fontSize: '0.8rem' }}></i> {stats.inboundCount} In
                          </div>
                          <div className="badge rounded-pill text-dark d-flex align-items-center gap-1" style={{ backgroundColor: '#e3f2fd', padding: '6px 12px' }}>
                            <i className="fas fa-arrow-up text-primary" style={{ fontSize: '0.8rem' }}></i> {stats.outboundCount} Out
                          </div>
                        </div>

                        {/* Stats List */}
                        <div className="d-flex flex-column gap-2 mb-4 text-secondary" style={{ fontSize: '0.85rem' }}>
                          <div className="d-flex justify-content-between">
                            <span>Total Calls:</span>
                            <span className="text-info fw-bold">{stats.totalCalls}</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Total Talktime:</span>
                            <span className="text-dark fw-bold">{formatDuration(stats.totalDuration)}</span>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Avg Duration:</span>
                            <span className="text-dark fw-bold">{formatDuration(stats.avgDuration)}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex-grow-1"></div>
                    )}

                    {/* Bottom Phone Number */}
                    {user.phone && (
                      <div className="mt-auto text-center text-secondary small pt-2 border-top">
                        {user.phone}
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>
    );
  };

  // Styled components matching dashboard design
  const Page = styled.div`
    min-height: 100vh;
    padding: 12px;
    background: transparent;
  `;
  const HeaderBar = styled.header`
    margin-bottom: 16px;
    border: 1px solid rgba(163,230,53,0.25);
    background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
    backdrop-filter: saturate(160%) blur(8px);
    border-radius: 16px;
    padding: 18px 20px;
    box-shadow: 0 8px 24px rgba(132,204,22,0.25);
  `;
  const Title = styled.h1`
    font-size: 1.5rem;
    margin: 0;
    font-weight: 800;
    letter-spacing: 0.2px;
    background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  `;
  const GlassPanel = styled.div`
    border: 1px solid rgba(163,230,53,0.25);
    background: rgba(255, 255, 255, 0.7);
    backdrop-filter: blur(8px) saturate(140%);
    border-radius: 16px;
    padding: 14px;
    box-shadow: 0 6px 24px rgba(132,204,22,0.18);
  `;

  const canAssignLeads = currentUser && ['admin', 'teamleader', 'telecaller-tl', 'hr'].includes(currentUser.userGroup);

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Monitoring</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Monitor the real-time status of users in the system
          </p>
          <span className="badge bg-primary">Total Users: {filteredUsers.length}</span>
        </div>
        {canAssignLeads && (
          <button
            className="btn btn-primary"
            style={{
              background: 'linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%)',
              border: 'none',
              color: '#14532d',
              fontWeight: '700',
              padding: '10px 14px',
              borderRadius: '12px',
              boxShadow: '0 6px 16px rgba(34,197,94,0.28)'
            }}
            onClick={() => navigate('/assign-leads')}
          >
            Assign Leads
          </button>
        )}
      </HeaderBar>



      <GlassPanel className="mb-3">
        <h5 className="mb-3 fw-semibold" style={{ color: '#0b1220' }}>Status Legend</h5>
        <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-lg-6 g-3">
          {Object.entries(statusIcons).map(([label, icon], idx) => (
            <div
              key={idx}
              className="col d-flex align-items-center gap-2 p-2 rounded shadow-sm"
              style={{ background: '#f1f5f9', color: '#0b1220', border: '1px solid rgba(15,23,42,0.06)' }}
            >
              <span style={{ fontSize: "1.5rem" }}>{icon}</span>
              <span className="fw-medium" style={{ color: '#0b1220' }}>
                {label === 'active' ? 'Active (BDM)' :
                  label === 'inactive' ? 'Inactive (BDM)' : label}
              </span>
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* Render user groups in specific order (excluding admins) */}
      {(() => {
        const order = ['user', 'telecaller-tl', 'bdm'];
        const roles = Object.keys(groupedUsers);
        
        // Sort roles: those in 'order' first, then others alphabetically
        const sortedRoles = roles.sort((a, b) => {
          const indexA = order.indexOf(a);
          const indexB = order.indexOf(b);
          
          if (indexA !== -1 && indexB !== -1) return indexA - indexB;
          if (indexA !== -1) return -1;
          if (indexB !== -1) return 1;
          return a.localeCompare(b);
        });

        return sortedRoles.map(role => (
          <GlassPanel key={role} className="mb-4">
            {renderGroup(role, groupedUsers[role])}
          </GlassPanel>
        ));
      })()}

      {Object.keys(groupedUsers).length === 0 && (
        <GlassPanel>
          <div className="text-center py-5">
            <h4>No users found</h4>
            <p className="text-muted">There are currently no users to monitor.</p>
          </div>
        </GlassPanel>
      )}

      {/* Assign Leads Modal Removed - navigation used instead */}
    </Page>
  );
};

export default Monitoring;