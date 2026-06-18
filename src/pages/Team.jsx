import React, { useState, useRef, useEffect } from "react";
import useUser from "../user/useUser";
import { Card, Tabs, Tab, Button } from "react-bootstrap";
import styled from "styled-components";

import UserTable from "../user/Usertable";
import AddUserForm from "../user/AddUserForm";
import EditUserForm from "../user/EditUserForm";
import api from "../api/axios";

// Styled components matching dashboard design
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #ffffff;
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

const GradientButton = styled.button`
  border: 0;
  color: #14532d;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
  white-space: nowrap;
  &:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(34,197,94,0.35); filter: brightness(1.02); }
  &:active { transform: translateY(0); }
`;

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  @media (min-width: 992px) { grid-template-columns: repeat(7, minmax(0, 1fr)); }
`;

const StatCard = styled.div`
  position: relative;
  border-radius: 18px;
  padding: 14px 14px 12px;
  color: #0b1220;
  box-shadow: 0 10px 22px rgba(15,23,42,0.16);
  overflow: hidden;
  background: ${p => {
    switch (p.$variant) {
      case 'total':
        return 'linear-gradient(135deg, #bbf7d0, #22c55e)';
      case 'leaders':
        return 'linear-gradient(135deg, #fee2e2, #f97373)';
      case 'bdm':
        return 'linear-gradient(135deg, #e0f2fe, #38bdf8)';
      case 'telecaller':
        return 'linear-gradient(135deg, #ede9fe, #a855f7)';
      case 'support':
        return 'linear-gradient(135deg, #fef3c7, #facc15)';
      case 'tech':
        return 'linear-gradient(135deg, #f9a8d4, #ec4899)';
      case 'hr':
        return 'linear-gradient(135deg, #ccfbf1, #14b8a6)';
      default:
        return 'linear-gradient(135deg, #e5f9ff, #bfdbfe)';
    }
  }};

  &::before {
    content: '';
    position: absolute;
    inset: 45% -40% -40% auto;
    background-image:
      radial-gradient(circle at 0 0, rgba(255,255,255,0.55) 0, rgba(255,255,255,0.55) 2px, transparent 2px);
    background-size: 10px 10px;
    opacity: 0.6;
    pointer-events: none;
  }
`;

const StatLabel = styled.div`
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(15,23,42,0.8);
`;

const StatValue = styled.div`
  font-size: 1.3rem;
  font-weight: 800;
  margin-top: 4px;
`;

const Team = () => {
  const { users, refreshUsers } = useUser(); // include a refresh if you update users after add/edit
  const [selectedUser, setSelectedUser] = useState(null);
  const [activeTab, setActiveTab] = useState("all-users");

  // Filter users based on their roles and exclude deleted users
  const activeUsers = users.filter(user => !user.deleted);
  const teamLeaders = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "teamleader" || user.userGroup?.toLowerCase().trim() === "team leader");
  const bdms = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "bdm");
  const telecallers = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "user");
  const customerSupport = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "customer-support");
  const techTeam = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "tech-team");
  const hrTeam = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "hr");
  const telecallerTls = activeUsers.filter(user => user.userGroup?.toLowerCase().trim() === "telecaller tl" || user.userGroup?.toLowerCase().trim() === "telecaller-tl");

  // Handle edit user
  const handleEdit = (user) => {
    setSelectedUser(user);
    setActiveTab("edit-user");
  };

  const hasFetched = useRef(false);

  useEffect(() => {
    if ((!users || users.length === 0) && refreshUsers && !hasFetched.current) {
      refreshUsers();
      hasFetched.current = true;
    }
  }, [refreshUsers, users.length]);

  const handleAddUserClick = () => {
    setActiveTab("add-user");
  };

  const handleUserAdded = () => {
    refreshUsers?.();         // Refresh users if needed
    setActiveTab("all-users");
  };

  const handleUserUpdated = () => {
    refreshUsers?.();         // Refresh after edit
    setActiveTab("all-users");
    setSelectedUser(null);
  };

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Users Dashboard</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Manage users, assign roles, and control login access.
          </p>
        </div>
        <GradientButton onClick={handleAddUserClick}>
          ➕ Add New User
        </GradientButton>
      </HeaderBar>

      {/* Stats */}
      <GlassPanel className="mb-3">
        <StatGrid>
          <StatCard $variant="total">
            <StatLabel>Total Users</StatLabel>
            <StatValue>{users.length}</StatValue>
          </StatCard>
          <StatCard $variant="leaders">
            <StatLabel>Team Leaders</StatLabel>
            <StatValue>{teamLeaders.length}</StatValue>
          </StatCard>
          <StatCard $variant="bdm">
            <StatLabel>BDMs</StatLabel>
            <StatValue>{bdms.length}</StatValue>
          </StatCard>
          <StatCard $variant="telecaller">
            <StatLabel>Telecallers</StatLabel>
            <StatValue>{telecallers.length}</StatValue>
          </StatCard>
          <StatCard $variant="support">
            <StatLabel>Customer Support</StatLabel>
            <StatValue>{customerSupport.length}</StatValue>
          </StatCard>
          <StatCard $variant="tech">
            <StatLabel>Tech Team</StatLabel>
            <StatValue>{techTeam.length}</StatValue>
          </StatCard>
          <StatCard $variant="hr">
            <StatLabel>HR Team</StatLabel>
            <StatValue>{hrTeam.length}</StatValue>
          </StatCard>
          <StatCard $variant="telecaller">
            <StatLabel>Telecaller TLs</StatLabel>
            <StatValue>{telecallerTls.length}</StatValue>
          </StatCard>
        </StatGrid>
      </GlassPanel>

      {/* Tabs */}
      <GlassPanel>
        <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} id="user-tabs" className="mb-0">
          <Tab eventKey="all-users" title="All Users">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={users} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="team-leaders" title="Team Leaders">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={teamLeaders} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="bdms" title="BDMs">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={bdms} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="telecallers" title="Telecallers">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={telecallers} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="customer-support" title="Customer Support">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={customerSupport} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="tech-team" title="Tech Team">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={techTeam} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="hr-team" title="HR Team">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={hrTeam} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>
          
          <Tab eventKey="telecaller-tl" title="Telecaller TLs">
            <Card className="shadow-sm">
              <Card.Body>
                <UserTable users={telecallerTls} onEdit={handleEdit} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="add-user" title="Add New User">
            <Card className="shadow-sm">
              <Card.Body>
                <AddUserForm onUserAdded={handleUserAdded} />
              </Card.Body>
            </Card>
          </Tab>

          <Tab eventKey="edit-user" title={selectedUser ? `Edit: ${selectedUser.username}` : "Edit User"} disabled={!selectedUser}>
            <Card className="shadow-sm">
              <Card.Body>
                {selectedUser ? (
                  <EditUserForm
                    user={selectedUser}
                    onClose={() => {
                      setSelectedUser(null);
                      setActiveTab("all-users");
                      refreshUsers?.();
                    }}
                  />
                ) : (
                  <div className="text-center py-5 text-muted">
                    <p>Please select a user from the list to edit.</p>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Tab>
        </Tabs>
      </GlassPanel>
    </Page>
  );
};

export default Team;