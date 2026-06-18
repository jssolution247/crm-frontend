import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../../store/usersSlice';
import { NavLink } from 'react-router-dom';
import { Navbar, Nav, Container, Button, Toast, ToastContainer, NavDropdown } from 'react-bootstrap';
import styled from 'styled-components';
import LogoutButton from '../common/LogoutButton';
import NotificationIcon from '../notifications/NotificationIcon';
import api from '../../api/axios';
import logo from '../../../img/image.png';

const PillNav = styled.nav`
  background: transparent;
  border: 0;
  border-radius: 9999px;
  padding: 0;
  display: inline-flex;
  gap: 8px;
  white-space: nowrap;
  align-items: center;

  @media (max-width: 991px) {
    flex-direction: column;
    width: 100%;
    align-items: stretch;
    border-radius: 12px;
    padding: 8px 0;
    gap: 4px;
  }
`;

const PillLink = styled(NavLink)`
  position: relative;
  padding: 6px 12px;
  border-radius: 9999px;
  text-decoration: none;
  color: #334155;
  font-weight: 600;
  font-size: 0.9rem;
  line-height: 1;
  transition: color 160ms ease;
  /* brand underline */
  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -6px;
    height: 2px;
    background: linear-gradient(90deg, #a3e635 0%, #22c55e 100%);
    transform: scaleX(0);
    transform-origin: center;
    transition: transform 220ms ease;
    border-radius: 2px;
  }
  &:hover {
    color: #0f172a;
    background: rgba(163,230,53,0.15);
    &::after { transform: scaleX(1); }
  }
  &.active {
    color: #ffffff;
    font-weight: 700;
    background: linear-gradient(135deg, #111827 0%, #0b1220 100%);
    box-shadow: inset 0 0 0 1px rgba(163,230,53,0.25), 0 6px 14px rgba(34,197,94,0.12);
    position: relative;
  }
  &.active::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -6px;
    height: 2px;
    background: linear-gradient(90deg, #a3e635 0%, #22c55e 100%);
    transform: scaleX(1);
    border-radius: 2px;
  }

  @media (max-width: 991px) {
    border-radius: 8px;
    padding: 10px 16px;
    &::after { display: none; } /* Hide underline on mobile */
    
    &:hover {
      background: rgba(0,0,0,0.05);
    }
    
    &.active {
      box-shadow: none;
      background: #eab308; /* Fallback or specific mobile active color if needed, but keeping consistent is better. Let's stick to the dark theme but maybe simplified. */
      background: linear-gradient(135deg, #111827 0%, #0b1220 100%);
      color: white;
    }
  }
`;

// Styled component for Dropdown to match PillLink styles
const StyledNavDropdown = styled(NavDropdown)`
  .dropdown-toggle {
    position: relative;
    padding: 6px 12px;
    border-radius: 9999px;
    text-decoration: none;
    color: #334155 !important;
    font-weight: 600;
    font-size: 0.9rem;
    line-height: 1;
    transition: color 160ms ease;
    border: none;
    background: transparent;

    &:hover {
      color: #0f172a !important;
      background: rgba(163,230,53,0.15);
    }
    
    &.show {
      color: #0f172a !important;
      background: rgba(163,230,53,0.15);
    }
    
    &::after {
      margin-left: 0.255em;
      vertical-align: 0.255em;
      content: "";
      border-top: 0.3em solid;
      border-right: 0.3em solid transparent;
      border-bottom: 0;
      border-left: 0.3em solid transparent;
    }
  }

  .dropdown-menu {
    border-radius: 12px;
    border: 1px solid rgba(0,0,0,0.08);
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    padding: 8px;
    margin-top: 8px;
  }

  .dropdown-item {
    border-radius: 8px;
    font-size: 0.9rem;
    padding: 8px 12px;
    font-weight: 500;
    
    &:hover {
      background-color: #f0fdf4;
      color: #15803d;
    }
    &.active {
      background-color: #22c55e;
      color: white;
    }
  }
`;

const UserBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border-radius: 0;
  border: 0;
  background: transparent;
  color: #0b1220;
  font-weight: 700;
`;

const Header = ({ showNavbar: showNavbarProp }) => {
  const { currentUser } = useSelector(state => state.users);
  const dispatch = useDispatch();
  const logout = () => dispatch(logoutUser());
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', variant: 'success' });
  const [hasOpenSession, setHasOpenSession] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Normalize user role to handle case/spacing differences (e.g. "Tech Team" vs "tech-team")
  const userRole = useMemo(() => {
    if (!currentUser?.userGroup) return '';
    const role = currentUser.userGroup.toLowerCase().trim();
    if (role === 'tech team') return 'tech-team';
    if (role === 'team leader') return 'teamleader';
    return role;
  }, [currentUser?.userGroup]);

  // If showNavbarProp is explicitly provided, use it; otherwise, determine based on user role
  const showNav = showNavbarProp !== undefined
    ? showNavbarProp
    : currentUser && ['admin', 'teamleader', 'customer-support', 'tech-team', 'bdm', 'user', 'hr', 'telecaller-tl'].includes(userRole);

  // Check if user is customer support or tech team
  const isRestrictedUser = userRole === 'customer-support' || userRole === 'tech-team';

  // Check if user is BDM
  const isBDMUser = userRole === 'bdm';

  const isTeamLeader = userRole === 'teamleader' || userRole === 'admin';

  const canSeeAttendanceButtons = !!currentUser && !['admin', 'teamleader'].includes(userRole);

  // Determine today's open session state for current user
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const fetchMyTodayStatus = async () => {
    if (!currentUser?.username) return;
    try {
      const y = today.getFullYear();
      const m = today.getMonth() + 1;
      const res = await api.get(`/attendance/${y}/${m}`);
      const data = Array.isArray(res?.data) ? res.data : [];
      const recs = data.filter(r => r?.username === currentUser.username && r?.date && new Date(r.date).setHours(0, 0, 0, 0) === today.getTime());
      const open = recs.some(r => r.loginTime && !r.logoutTime);
      setHasOpenSession(!!open);
    } catch (_) {
      // ignore
    }
  };

  useEffect(() => {
    fetchMyTodayStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.username]);

  useEffect(() => {
    const handler = () => fetchMyTodayStatus();
    window.addEventListener('attendance-updated', handler);
    const id = setInterval(handler, 30000);
    return () => { window.removeEventListener('attendance-updated', handler); clearInterval(id); };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCheck = async (action) => {
    const uid = currentUser?._id || currentUser?.id;
    if (!uid) {
      setToast({ show: true, message: 'Missing user id', variant: 'danger' });
      return;
    }
    try {
      setLoading(true);
      await api.post(`/attendance/${action}`, { userId: uid });
      setToast({ show: true, message: action === 'login' ? 'Checked in successfully' : 'Checked out successfully', variant: 'success' });
      window.dispatchEvent(new Event('attendance-updated'));
      await fetchMyTodayStatus();
    } catch (e) {
      setToast({ show: true, message: `Failed to ${action === 'login' ? 'check in' : 'check out'}`, variant: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const getMenuItems = () => {
    if (!showNav) return [];
    if (userRole === 'customer-support') {
      return [
        { label: 'Customer Support', to: '/customer-support' },
        { label: 'Tasks', to: '/tasks' },
      ];
    }

    if (userRole === 'tech-team') {
      return [
        { label: 'Project Form', to: '/leads' },
        { label: 'Tasks', to: '/tasks' },
      ];
    }
    if (isBDMUser) {
      return [
        { label: 'BDM', to: '/bdm' },
        { label: 'Tasks', to: '/tasks' },
      ];
    }

    // Telecallers (Regular Users) - Restricted Access
    if (userRole === 'user') {
      return [
        { label: 'Call', to: '/call' },
        { label: 'Live Location', to: '/livelocation' },
        { label: 'Tasks', to: '/tasks' },
      ];
    }

    // Telecallers TL
    if (userRole === 'telecaller-tl') {
      return [
        { label: 'Monitoring', to: '/Monitoring' },
        { label: 'Call', to: '/call' },
        { label: 'Tasks', to: '/tasks' },
        { label: 'Live Location', to: '/livelocation' },
        { label: 'Appointment', to: '/appointment' },
      ];
    }

    if (userRole === 'hr') {
      return [
        { label: 'Attendance', to: '/attendance' },
        { label: 'Tasks', to: '/tasks' },
        { label: 'Team', to: '/team' },
        { label: 'Live Location', to: '/livelocation' },
        { label: 'Customer Support', to: '/customer-support' },
      ];
    }

    // For Admin and Team Leader and others
    const items = [
      { label: 'Dashboard', to: '/Index' },
      { label: 'Monitoring', to: '/Monitoring' },
      { label: 'Project Forms', to: '/leads' },
      // Tasks will be conditionally structured below
    ];

    if (isTeamLeader) {
      items.push({
        label: 'Tasks',
        children: [
          { label: 'Tasks List', to: '/tasks' },
          { label: 'Tech Team', to: '/team-reports' }
        ]
      });
    } else {
      items.push({ label: 'Tasks', to: '/tasks' });
    }

    items.push(
      { label: 'Team', to: '/team' },
      { label: 'Appointment', to: '/appointment' },
      { label: 'BDM', to: '/bdm' },
      { label: 'Call', to: '/call' },
      { label: 'Live Location', to: '/livelocation' },
      { label: 'Attendance', to: '/attendance' },
      { label: 'Customer Support', to: '/customer-support' }
    );
    return items;
  };
  const menuItems = getMenuItems();

  return (
    <Navbar
      expand="lg"
      className={`py-2 border-0`}
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1020,
        background: 'transparent',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        boxShadow: 'none',
        borderBottom: 'transparent'
      }}
    >
      <Container fluid className="align-items-center">
        <Navbar.Brand as={NavLink} to="/Index" className="d-flex align-items-center">
          <img src={logo} alt="Logo" height="44" className="me-2" />
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="mainNav" />
        <Navbar.Collapse id="mainNav">
          {showNav && (
            <Nav className="mx-lg-auto my-2 my-lg-0 flex-nowrap">
              <PillNav>
                {menuItems.map((item, idx) => {
                  if (item.children) {
                    return (
                      <StyledNavDropdown key={idx} title={item.label} id={`nav-dropdown-${idx}`}>
                        {item.children.map((child, cIdx) => (
                          <NavDropdown.Item key={cIdx} as={NavLink} to={child.to} id={`header-nav-dropdown-${child.label.replace(/\s+/g, '-').toLowerCase()}`}>
                            {child.label}
                          </NavDropdown.Item>
                        ))}
                      </StyledNavDropdown>
                    );
                  }
                  return (
                    <PillLink key={item.to} to={item.to} end id={`header-nav-${item.label.replace(/\s+/g, '-').toLowerCase()}`}>
                      {item.label}
                    </PillLink>
                  );
                })}
              </PillNav>
            </Nav>
          )}

          <div className="ms-lg-auto d-flex align-items-center gap-3 mt-3 mt-lg-0">
            {currentUser && (
              <>
                <NotificationIcon />
                {canSeeAttendanceButtons && (
                  <div className="d-flex align-items-center gap-2">
                    <Button
                      size="sm"
                      variant="success"
                      disabled={loading || hasOpenSession}
                      onClick={() => handleCheck('login')}
                    >
                      <i className="bi bi-box-arrow-in-right" /> Check In
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      disabled={loading || !hasOpenSession}
                      onClick={() => handleCheck('logout')}
                    >
                      <i className="bi bi-box-arrow-right" /> Check Out
                    </Button>
                  </div>
                )}
                <UserBadge>
                  <i className="bi bi-person-circle" />
                  {currentUser.name || currentUser.username}
                </UserBadge>
                <LogoutButton onClick={logout} />
              </>
            )}
          </div>
        </Navbar.Collapse>

        <ToastContainer position="top-end" className="p-3" style={{ zIndex: 1080 }}>
          <Toast bg={toast.variant} onClose={() => setToast((t) => ({ ...t, show: false }))} show={toast.show} delay={2500} autohide>
            <Toast.Body className={toast.variant === 'warning' ? '' : 'text-white'}>{toast.message}</Toast.Body>
          </Toast>
        </ToastContainer>
      </Container>
    </Navbar>
  );
};

export default Header;