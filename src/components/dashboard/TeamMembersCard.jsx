import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Card from 'react-bootstrap/Card';
import Button from 'react-bootstrap/Button';
import Badge from 'react-bootstrap/Badge';
import { UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import classNames from 'classnames';
import useUser from '../../user/useUser';
import { fetchAdminStatus } from '../../store/usersSlice';

const TeamMembersCard = () => {
  const navigate = useNavigate();
  const { users } = useUser();
  const dispatch = useDispatch();
  
  // Get state from Redux store
  const { adminStatus } = useSelector(state => state.users);

  useEffect(() => {
    dispatch(fetchAdminStatus());
  }, [dispatch]);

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
    
    // For other users, fallback to loginStatus
    return user.loginStatus || 'inactive';
  };

  // Get recently added team members (last 5, sorted by creation date)
  const getRecentlyAddedMembers = () => {
    if (!users || users.length === 0) return [];

    // Filter out admin users and sort by createdAt (newest first)
    const teamMembers = users
      .filter(user => user.userGroup !== 'admin')
      .sort((a, b) => {
        // Use _id timestamp if createdAt is not available (fallback for existing users)
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(a._id.toString().substring(0, 8) * 1000);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(b._id.toString().substring(0, 8) * 1000);
        return dateB - dateA;
      })
      .slice(0, 5); // Get only the 5 most recent

    return teamMembers.map(user => {
      const createdAt = user.createdAt ? new Date(user.createdAt) : new Date(user._id.toString().substring(0, 8) * 1000);
      const isNew = (Date.now() - createdAt.getTime()) < (7 * 24 * 60 * 60 * 1000); // 7 days
      const status = getUserStatus(user);

      return {
        id: user.id || user._id,
        name: user.name || user.username, // Use full name if available, otherwise username
        username: user.username,
        designation: user.designation || '', // Add designation
        initials: (user.name ? user.name.substring(0, 2) : user.username.substring(0, 2)).toUpperCase(),
        role: user.userGroup === 'teamleader' ? 'Team Leader' : 
              user.userGroup === 'bdm' ? 'BDM' : 
              user.userGroup === 'user' ? 'Telecaller' : 
              user.userGroup === 'customer-support' ? 'Customer Support' : 
              user.userGroup === 'tech-team' ? 'Tech Team' : user.userGroup,
        status: status,
        avatarUrl: '',
        createdAt: createdAt,
        isNew: isNew,
        loginTime: user.loginTime ? new Date(user.loginTime) : null,
        logoutTime: user.logoutTime ? new Date(user.logoutTime) : null
      };
    });
  };

  const recentMembers = getRecentlyAddedMembers();
  const totalTeamMembers = users ? users.filter(user => user.userGroup !== 'admin').length : 0;

  return (
    <Card className="mb-3 border-0 bg-transparent">
      <Card.Header className="d-flex justify-content-between align-items-center border-0 bg-transparent">
        <div>
          <h6 className="mb-0" style={{ color: '#14532d', fontWeight: 800 }}>Recently Added Team Members</h6>
          <small style={{ color: '#475569' }}>{totalTeamMembers} total members</small>
          {adminStatus && (
            <div className="mt-1">
              <Badge style={{ backgroundColor: adminStatus.status === 'active' ? '#86efac' : '#e2e8f0', color: '#0b1220' }}>
                Admin: {adminStatus.username} ({adminStatus.status === 'active' ? 'Active' : 'Inactive'})
              </Badge>
            </div>
          )}
        </div>
        <Button size="sm" onClick={() => navigate('/team')} style={{ borderColor: '#86efac', color: '#14532d', background: 'linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%)' }}>
          <UserPlus size={16} className="me-1" />
          Add Member
        </Button>
      </Card.Header>

      <Card.Body>
        {recentMembers.length > 0 ? (
          recentMembers.map((member) => (
            <div
              key={member.id}
              className="d-flex justify-content-between align-items-center mb-3 pb-3"
              style={{ borderBottom: '1px solid rgba(163,230,53,0.25)' }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center fw-bold position-relative"
                  style={{ width: 40, height: 40, background: '#e2f7d3', color: '#166534' }}
                >
                  {member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      className="rounded-circle"
                      style={{ width: 40, height: 40, objectFit: 'cover' }}
                    />
                  ) : (
                    member.initials
                  )}
                  {member.isNew && (
                    <Badge 
                      bg="success"
                      className="position-absolute top-0 start-100 translate-middle"
                      style={{ fontSize: '0.6rem', transform: 'translate(-50%, -50%)', backgroundColor: '#86efac', color: '#0b1220' }}
                    >
                      NEW
                    </Badge>
                  )}
                </div>

                <div>
                  <div className="d-flex align-items-center gap-2">
                    <p className="mb-0 fw-medium" style={{ color: '#0b1220' }}>{member.name}</p>
                    {member.isNew && (
                      <Badge className="fs-6" style={{ backgroundColor: '#86efac', color: '#0b1220' }}>New</Badge>
                    )}
                  </div>
                  <div>
                    <small style={{ color: '#475569' }}>{member.role}</small>
                    {member.designation && (
                      <small className="d-block" style={{ color: '#64748b' }}>{member.designation}</small>
                    )}
                  </div>
                </div>

              </div>

              <div className="d-flex flex-column align-items-end">
                <div className="d-flex align-items-center mb-1">
                  <span
                    className={classNames('rounded-circle', {
                      'bg-success': member.status === 'active',
                      'bg-secondary': member.status !== 'active',
                    })}
                    style={{ width: 8, height: 8 }}
                  />
                  <small className="ms-2" style={{ color: '#64748b' }}>
                    {member.status === 'active' ? 'Online' : 'Offline'}
                  </small>
                </div>
                <small style={{ color: '#64748b' }}>
                  Login: {member.loginTime ? member.loginTime.toLocaleString() : '—'}
                </small>
                <small style={{ color: '#64748b' }}>
                  Logout: {member.logoutTime ? member.logoutTime.toLocaleString() : '—'}
                </small>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-muted py-3">
            <p className="mb-0">No team members found</p>
            <small>Add your first team member to get started</small>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default TeamMembersCard;