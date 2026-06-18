import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import StatCard from '../components/dashboard/StatCard';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import TeamMembersCard from '../components/dashboard/TeamMembersCard';
import RevenueContractsChart from '../components/dashboard/RevenueContractsChart';
import TaskGaugeCard from '../components/dashboard/TaskGaugeCard';
import { Users, ClipboardList, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import useUser from '../user/useUser';

import { Modal } from 'react-bootstrap';
import AssignLeadsForm from '../user/AssignLeadsForm';

import InvoiceModal from '../components/InvoiceModal';
import RevenueReportModal from '../components/dashboard/RevenueReportModal';
import { fetchDashboardStats } from '../store/dashboardSlice';
import { fetchTasks } from '../store/tasksSlice';
import { useNotifications } from '../contexts/NotificationContext';
import styled from 'styled-components';
import AttendanceDashboard from './AttendanceDashboard';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Styled components for modern gradient design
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

const Subtitle = styled.p`
  margin: 4px 0 0 0;
  color: #475569;
`;

const ActionsGroup = styled.div`
  display: flex;
  gap: 10px;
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

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
`;

// Additional visual elements to differentiate layout
const Hero = styled.div`
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  padding: 22px 20px;
  border: 1px solid rgba(163,230,53,0.25);
  background: radial-gradient(800px 300px at 0% 0%, rgba(190,242,100,0.45), transparent 55%),
              radial-gradient(600px 280px at 100% 0%, rgba(134,239,172,0.35), transparent 50%),
              linear-gradient(135deg, rgba(255,255,255,0.85), rgba(236,252,203,0.85));
  box-shadow: 0 10px 28px rgba(132,204,22,0.25);
`;

const Pill = styled.span`
  display: inline-block;
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 999px;
  color: #0b1220;
  background: linear-gradient(135deg, #a7f3d0, #93c5fd);
  font-weight: 700;
  letter-spacing: 0.2px;
`;

const Index = () => {
  const navigate = useNavigate();
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const { addNotification } = useNotifications(); // Add this hook

  const { users, refreshUsers, socket, currentUser } = useUser();
  const dispatch = useDispatch();

  // Get state from Redux store
  const { stats, revenue } = useSelector(state => state.dashboard);
  const { items: tasks } = useSelector(state => state.tasks);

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

  const activeUsers = users.filter(user => getUserStatus(user) === 'active').length;
  const totalUsers = users.length;

  // --- Initial load ---
  useEffect(() => {
    dispatch(fetchDashboardStats());
    dispatch(fetchTasks());
    refreshUsers && refreshUsers();

    const interval = setInterval(() => {
      dispatch(fetchDashboardStats());
      refreshUsers && refreshUsers();
    }, 10000);

    return () => clearInterval(interval);
  }, [dispatch, refreshUsers]);

  // --- Listen for real-time appointment updates ---
  useEffect(() => {
    if (socket) {
      // Listen for appointment updates
      const handleAppointmentUpdate = (data) => {
        console.log('Received appointment update:', data);
        // Refresh appointment data when an update is received
        dispatch(fetchDashboardStats());
      };

      socket.on('appointmentUpdated', handleAppointmentUpdate);
      console.log('Listening for appointment updates');

      // Clean up listener on unmount
      return () => {
        socket.off('appointmentUpdated', handleAppointmentUpdate);
        console.log('Stopped listening for appointment updates');
      };
    }
  }, [socket, dispatch]);

  // --- Derived values ---
  const contractTrend = stats.currentMonth >= stats.previousMonth ? 'up' : 'down';
  const revenueTrend = revenue.current >= revenue.previous ? 'up' : 'down';
  const taskTrend = tasks.filter(t => t.status === 'pending' && new Date(t.dueDate) < new Date()).length > 0 ? 'down' : 'up';

  // --- Task stats ---
  const taskStats = {
    totalDue: tasks.filter(t => t.status === 'pending').length,
    overdue: tasks.filter(t => t.status === 'pending' && new Date(t.dueDate) < new Date()).length
  };

  // Function to test notifications
  const testNotification = () => {
    addNotification({
      id: Date.now(),
      type: 'task_assigned',
      title: 'Test Notification',
      message: 'This is a test notification to verify the system is working',
      timestamp: new Date(),
      read: false,
      taskId: 'test-123',
      assignedBy: 'System'
    });
  };

  const generateInvoice = () => {
    setShowInvoiceModal(true);
  };

  return (
    <Page>
      <HeaderBar className="mb-2">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <Title> My Dashboard</Title>
            <Subtitle>
              Welcome{currentUser?.fullName ? `, ${currentUser.fullName}` : currentUser?.username ? `, ${currentUser.username}` : ''}. Here's what's happening today.
            </Subtitle>
          </div>
          <ActionsGroup>
            {/* <GradientButton onClick={testNotification}>Test Notification</GradientButton>
            <GradientButton onClick={() => setShowReportModal(true)}>Revenue Reports</GradientButton> */}
            <GradientButton onClick={() => setShowAssignModal(true)}>Assign Leads</GradientButton>
            <GradientButton onClick={() => navigate('/comparison')}>Comparisons</GradientButton>
            <GradientButton onClick={() => navigate('/team-reports')}>Team Reports</GradientButton>
            <GradientButton onClick={generateInvoice}>Generate Invoice</GradientButton>
          </ActionsGroup>
        </div>
      </HeaderBar>

      {/* Hero Revenue Highlight */}
      <Hero className="mb-3">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-6">
            <div className="d-flex align-items-center gap-2 mb-2">
              <Pill>Current Month</Pill>
              <small className="text-muted">Net Sales</small>
            </div>
            <div className="d-flex align-items-baseline gap-3">
              <h2 className="m-0" style={{ color: '#7348e7ff', fontWeight: 800, letterSpacing: 0.2 }}>
                ₹{Number(revenue.current).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
              <span className={`badge ${revenueTrend === 'up' ? 'bg-success' : 'bg-danger'}`}>
                {revenueTrend === 'up' ? '+' : '-'}
                {Math.abs(revenue.current - revenue.previous).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <p className="mb-0 mt-2" style={{ color: 'rgba(219, 97, 41, 0.75)' }}>
              Compared to last month ({new Date().toLocaleString('default', { month: 'long' })})
            </p>
          </div>
          <div className="col-12 col-lg-6">
            <div className="row g-3">
              <div className="col-6">
                <GlassPanel>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small">Contracts</div>
                      <div className="fw-bold" style={{ color: '#0251eeff' }}>{stats.currentMonth}</div>
                    </div>
                    {contractTrend === 'up' ? <ArrowUpRight size={20} color="green" /> : <ArrowDownRight size={20} color="red" />}
                  </div>
                </GlassPanel>
              </div>
              <div className="col-6">
                <GlassPanel>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small">Active Users</div>
                      <div className="fw-bold" style={{ color: '#3d74e2ff' }}>{activeUsers}</div>
                    </div>
                    <Users size={20} color="#93c5fd" />
                  </div>
                </GlassPanel>
              </div>
            </div>
          </div>
        </div>
      </Hero>

      <main>
        {/* Asymmetric three-column layout */}
        <div className="row g-3 mb-3">
          {/* Left: Vertical KPI stack */}
          <div className="col-12 col-lg-3">
            <div className="d-flex flex-column gap-3">
              {/* <GlassPanel>
                <StatCard
                  title="Net Sales"
                  value={`₹${Number(revenue.current).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  icon={revenueTrend === 'up' ? <ArrowUpRight size={24} color="green" /> : <ArrowDownRight size={24} color="red" />}
                  change={{ value: Math.abs(revenue.current - revenue.previous).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), trend: revenueTrend }}
                />
              </GlassPanel>
              <GlassPanel>
                <StatCard
                  title=" Contracts"
                  value={stats.currentMonth}
                  icon={contractTrend === 'up' ? <ArrowUpRight size={24} color="green" /> : <ArrowDownRight size={24} color="red" />}
                  change={{ value: Math.abs(stats.currentMonth - stats.previousMonth), trend: contractTrend }}
                  subtitle={`Total: ${stats.currentMonth}`}
                />
              </GlassPanel>
              <GlassPanel>
                <StatCard
                  title="Active Users"
                  value={activeUsers}
                  icon={<Users size={24} />}
                  subtitle={`Total: ${totalUsers}`}
                /> */}
              {/* </GlassPanel> */}
              <GlassPanel style={{ height: 420 }}>
                <TaskGaugeCard />
              </GlassPanel>
            </div>
          </div>

          {/* Center: Large chart */}
          <div className="col-12 col-lg-6">
            <GlassPanel style={{ height: 420 }}>
              <RevenueContractsChart currentStats={{ sales: revenue.current, signed: stats.currentMonth }} />
            </GlassPanel>
          </div>

          {/* Right: Recent activity */}
          <div className="col-12 col-lg-3">
            <GlassPanel style={{ height: 420 }}>
              <ActivityFeed />
            </GlassPanel>
          </div>
        </div>

        <div className="row g-3 mb-4 align-items-stretch">
          <div className="col-12 col-lg-6">
            <GlassPanel style={{ height: 420, display: 'flex', flexDirection: 'column' }}>
              <div className="d-flex justify-content-between align-items-center mb-2" style={{ borderBottom: '1px solid rgba(163,230,53,0.25)', paddingBottom: 6 }}>
                <h6 className="mb-0" style={{ color: '#14532d', fontWeight: 800 }}>Weekly Attendance Overview</h6>
                <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/attendance')}>View Summary</button>
              </div>
              <div style={{ flex: 1 }}>
                <AttendanceDashboard chartOnly framed={false} showHeader={false} cardHeight={390} />
              </div>
            </GlassPanel>
          </div>
          <div className="col-12 col-lg-6">
            <GlassPanel style={{ height: 420, overflow: 'auto' }}>
              <TeamMembersCard />
            </GlassPanel>
          </div>
        </div>


      </main>

      {/* Invoice Modal */}
      <InvoiceModal
        show={showInvoiceModal}
        onHide={() => setShowInvoiceModal(false)}
        companyInfo={{
          name: 'Jothi Software Solutions',
          address: 'No 624, Khivraj Building, Third Floor, Anna Salai, Thousand Lights',
          city: 'Chennai',
          state: 'Tamil Nadu',
          country: 'India',
          gstin: '33AKQPY8114R1Z3'
        }}
      />

      {/* Revenue Report Modal */}
      <RevenueReportModal
        show={showReportModal}
        onHide={() => setShowReportModal(false)}
      />

      {/* Assign Leads Modal */}
      <Modal size="lg" show={showAssignModal} onHide={() => setShowAssignModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold" style={{ color: '#14532d' }}>Assign Telecaller Leads</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <AssignLeadsForm users={users} />
        </Modal.Body>
      </Modal>
    </Page>
  );
};

export default Index;
