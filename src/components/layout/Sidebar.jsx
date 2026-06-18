import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  FaTachometerAlt, FaUsers, FaBullseye, FaTasks, FaCalendarAlt,
  FaChartBar, FaUserPlus, FaCog, FaChevronLeft, FaChevronRight, FaSignOutAlt, FaComments
} from 'react-icons/fa';
import Button from 'react-bootstrap/Button';
import LogoutButton from '../common/LogoutButton';

import useUser from '../../user/useUser';

const SidebarItem = ({ icon, label, to, children, collapsed, id }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (children) {
    return (
      <div className="d-flex flex-column" id={id}>
        <div
          className="d-flex align-items-center gap-2 p-2 rounded text-decoration-none text-dark"
          style={{ cursor: 'pointer' }}
          onClick={() => setIsOpen(!isOpen)}
        >
          {icon}
          {!collapsed && (
            <>
              <span className="flex-grow-1">{label}</span>
              <FaChevronRight
                size={12}
                style={{ transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}
              />
            </>
          )}
        </div>
        {isOpen && !collapsed && (
          <div className="d-flex flex-column ms-3 ps-2 border-start gap-1 my-1">
            {children.map((child, idx) => (
              <NavLink
                key={idx}
                to={child.to}
                id={`${id}-child-${idx}`}
                className={({ isActive }) =>
                  `d-block p-1 ps-2 text-decoration-none rounded ${isActive ? 'text-primary fw-bold bg-light' : 'text-secondary'}`
                }
                style={{ fontSize: '0.9em' }}
              >
                {child.label}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink
      to={to}
      id={id}
      className={({ isActive }) =>
        `d-flex align-items-center gap-2 p-2 rounded text-decoration-none 
         ${isActive ? 'bg-primary text-white fw-semibold' : 'text-dark'}
         ${collapsed ? 'justify-content-center' : ''}`
      }
    >
      {icon}
      {!collapsed && <span>{label}</span>}
    </NavLink>
  );
};

import { companyConfig } from '../../config/companyConfig';
const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { logout, currentUser } = useUser();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Define which sidebar items to show based on user role
  const getVisibleItems = () => {
    const userGroup = currentUser?.userGroup?.toLowerCase().trim();
    const isAdminOrLeader = userGroup === 'admin' || userGroup === 'teamleader' || userGroup === 'team leader';
    const hasTasksAccess = ['admin', 'teamleader', 'team leader', 'tech team', 'techteam', 'customer support', 'bdm'].includes(userGroup);

    // Base items
    let items = [
      { icon: <FaTachometerAlt />, label: "Dashboard", to: "/center" },
      { icon: <FaComments />, label: "Chat", to: "/chat" },
    ];

    // Admin Specific Items (Part 1 - Monitoring, Leads)
    if (isAdminOrLeader) {
      items.push(
        { icon: <FaUsers />, label: "Monitoring", to: "/Monitoring" },
        { icon: <FaBullseye />, label: "Leads", to: "/leads" }
      );
    }

    if (isAdminOrLeader || userGroup === 'hr') {
      items.push({ icon: <FaBullseye />, label: "Assign Leads", to: "/assign-leads" });
    }

    // Tasks Link
    if (hasTasksAccess) {
      items.push({ icon: <FaTasks />, label: "Tasks", to: "/tasks" });
    }

    // Admin Specific Items (Part 2 - Calendar, Team, Appointment)
    if (isAdminOrLeader) {
      items.push(
        { icon: <FaCalendarAlt />, label: "Calendar", to: "/calendar" },
        { icon: <FaUserPlus />, label: "Team", to: "/team" },
        { icon: <FaUserPlus />, label: "Appointment", to: "/appointment" }
      );
    }

    // Common Items for everyone (or specifically role based, but previously were base)
    // Note: Previous Sidebar had Call, BDM, Support in base items.
    items.push(
      { icon: <FaSignOutAlt />, label: "Call", to: "/call" },
      { icon: <FaSignOutAlt />, label: "BDM", to: "/bdm" },
      { icon: <FaUsers />, label: "Customer Support", to: "/customer-support" }
    );

    return items;
  };

  const visibleItems = getVisibleItems();

  return (
    <div
      className={`d-flex flex-column border-end bg-light transition-all ${collapsed ? 'sidebar-collapsed' : 'sidebar-expanded'
        }`}
      style={{
        height: '100vh',
        width: collapsed ? '60px' : '240px',
        transition: 'width 0.3s',
        padding: '10px'
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-3">
        {!collapsed && (
          <div className="d-flex align-items-center gap-2">
            <img src={companyConfig.logoPath || "https://bnytechnologies.in/img/logo.png"} alt="Logo" style={{ width: 30, height: 30 }} />

            <span className="fw-bold">{companyConfig.name}</span>
          </div>
        )}
        <Button
          variant="light"
          size="sm"
          className="rounded-circle"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <FaChevronRight size={14} /> : <FaChevronLeft size={14} />}
        </Button>
      </div>

      <nav className="d-flex flex-column gap-1">
        {visibleItems.map((item, index) => (
          <SidebarItem
            key={index}
            icon={item.icon}
            label={item.label}
            to={item.to}
            children={item.children}
            collapsed={collapsed}
            id={`sidebar-nav-${item.label.replace(/\s+/g, '-').toLowerCase()}`}
          />
        ))}
      </nav>

      <div className="mt-auto pt-3">
        <SidebarItem icon={<FaCog />} label="Settings" to="/settings" collapsed={collapsed} />
        {currentUser && (
          <div className="mt-2 d-flex justify-content-center">
            <LogoutButton onClick={handleLogout} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;