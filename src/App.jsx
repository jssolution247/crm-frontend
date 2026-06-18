import { useSelector } from "react-redux";
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROLES } from './constants/roles';
import useSocketAutoConnect from "./hooks/useSocketAutoConnect";
import { Toaster } from 'react-hot-toast';
import React, { Suspense, lazy } from 'react';
import ProtectedLayout from "./components/layout/ProtectedLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import { SipProvider } from "./contexts/SipContext";

// Lazy load pages
const Monitoring = lazy(() => import("./pages/Monitoring"));
const Leads = lazy(() => import("./pages/Leads"));
const Tasks = lazy(() => import("./pages/Tasks"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Reports = lazy(() => import("./pages/Reports"));
const Team = lazy(() => import("./pages/Team"));
const Index = lazy(() => import("./pages/Index"));
const Call = lazy(() => import("./Call"));
const Apointment = lazy(() => import("./Apointment"));
const BDM = lazy(() => import("./BDM"));
const LiveLocation = lazy(() => import("./Livelocation"));
const Login = lazy(() => import("./pages/Login"));
const Attendance = lazy(() => import("./pages/Attendance"));
const CustomerSupport = lazy(() => import("./pages/CustomerSupport"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const TeamReportsPage = lazy(() => import("./pages/TeamReportsPage"));
const Comparison = lazy(() => import("./pages/Comparison"));
const AssignLeads = lazy(() => import("./pages/AssignLeads"));

// Route protection component
const RequireRole = ({ allowedRoles, children, path }) => {
  const { currentUser } = useSelector((state) => state.users);

  // Normalize user role
  let userGroup = currentUser?.userGroup?.toLowerCase().trim();
  if (userGroup === 'tech team') userGroup = ROLES.TECH_TEAM;
  if (userGroup === 'team leader') userGroup = ROLES.TEAM_LEADER;

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Allow tech team and customer support users to access only leads, customer-support, and tech-team pages
  if ((userGroup === ROLES.TECH_TEAM || userGroup === ROLES.CUSTOMER_SUPPORT) && !["/leads", "/customer-support", "/tech-team", "/team-reports", "/tasks", "/chat"].includes(path)) {
    return <Navigate to="/leads" replace />;
  }

  // Allow telecallers (regular users) to access only call, livelocation, tasks, and chat pages
  if (userGroup === ROLES.USER && !["/call", "/livelocation", "/tasks", "/chat"].includes(path)) {
    return <Navigate to="/call" replace />;
  }

  // Allow HR to access only attendance, tasks, team, livelocation, and customer-support pages
  if (userGroup === ROLES.HR && !["/attendance", "/tasks", "/team", "/livelocation", "/customer-support"].includes(path)) {
    return <Navigate to="/attendance" replace />;
  }

  // Allow Telecallers TL to access only call, tasks, livelocation, appointment, and monitoring pages
  if (userGroup === ROLES.TELECALLER_TL && !["/call", "/tasks", "/livelocation", "/appointment", "/monitoring"].includes(path)) {
    return <Navigate to="/monitoring" replace />;
  }

  return allowedRoles.includes(userGroup) ? children : <Navigate to="/leads" replace />;
};

const LoadingFallback = () => (
  <div className="d-flex justify-content-center align-items-center vh-100">
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

const App = () => {
  const { currentUser } = useSelector((state) => state.users);

  // Initialize socket connection automatically
  useSocketAutoConnect();

  // Since we're removing the sidebar completely, we'll pass a fixed value
  const showNavbar = true;

  return (
    <>
      <Toaster position="top-right" />
      <ErrorBoundary>
        <SipProvider>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              <Route
                path="/customer-support"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.CUSTOMER_SUPPORT, ROLES.HR]} path="/customer-support">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <CustomerSupport />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/team-reports"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.TECH_TEAM]} path="/team-reports">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <TeamReportsPage />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  currentUser ? <Navigate to="/index" replace /> : <Navigate to="/login" replace />
                }
              />

              <Route
                path="/index"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER]} path="/index">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Index />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/monitoring"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.TELECALLER_TL]} path="/monitoring">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Monitoring />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/leads"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.CUSTOMER_SUPPORT, ROLES.TECH_TEAM]} path="/leads">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Leads />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/tasks"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.BDM, ROLES.CUSTOMER_SUPPORT, ROLES.TECH_TEAM, ROLES.USER, ROLES.HR, ROLES.TELECALLER_TL]} path="/tasks">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Tasks />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/calendar"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER]} path="/calendar">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Calendar />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/comparison"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER]} path="/comparison">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Comparison />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/reports"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER]} path="/reports">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Reports />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/attendance"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.HR]} path="/attendance">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Attendance />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/team"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.HR]} path="/team">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Team />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/assign-leads"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.HR]} path="/assign-leads">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <AssignLeads />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/appointment"
                element={
                  <RequireRole allowedRoles={[ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.TELECALLER_TL]} path="/appointment">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Apointment />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/call"
                element={
                  <RequireRole allowedRoles={[ROLES.USER, ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.TELECALLER_TL]} path="/call">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Call />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/livelocation"
                element={
                  <RequireRole allowedRoles={[ROLES.USER, ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.BDM, ROLES.HR, ROLES.TELECALLER_TL]} path="/livelocation">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <LiveLocation />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/bdm"
                element={
                  <RequireRole allowedRoles={[ROLES.BDM, ROLES.ADMIN, ROLES.TEAM_LEADER]} path="/bdm">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <BDM />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="/chat"
                element={
                  <RequireRole allowedRoles={[ROLES.USER, ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.CUSTOMER_SUPPORT, ROLES.TECH_TEAM]} path="/chat">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <ChatPage />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />

              <Route
                path="*"
                element={
                  <RequireRole allowedRoles={[ROLES.USER, ROLES.ADMIN, ROLES.TEAM_LEADER, ROLES.CUSTOMER_SUPPORT, ROLES.TECH_TEAM]} path="*">
                    <ProtectedLayout showNavbar={showNavbar}>
                      <Index />
                    </ProtectedLayout>
                  </RequireRole>
                }
              />
            </Routes>
          </Suspense>
        </SipProvider>
      </ErrorBoundary>
    </>
  );
};

export default App;