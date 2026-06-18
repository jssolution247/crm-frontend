import React, { useState, useEffect, useRef } from "react";
import useUser from "../user/useUser";
import { Card, Table, Badge, Button, Modal, Toast, ToastContainer } from "react-bootstrap";
import styled from "styled-components";
import api from "../api/axios";
import AssignLeadsForm from "../user/AssignLeadsForm";

// Styled components matching the CRM design system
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
  padding: 20px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
  margin-bottom: 20px;
`;

const AssignLeads = () => {
  const { users, refreshUsers, currentUser } = useUser();
  const [leadStats, setLeadStats] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [showClearLeadsModal, setShowClearLeadsModal] = useState(false);
  const [isClearingLeads, setIsClearingLeads] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", variant: "success" });
  
  // View Leads State
  const [showViewLeadsModal, setShowViewLeadsModal] = useState(false);
  const [viewLeadsData, setViewLeadsData] = useState([]);
  const [isViewingLeadsLoading, setIsViewingLeadsLoading] = useState(false);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (!users || users.length === 0 && !hasFetched.current) {
        refreshUsers?.();
        hasFetched.current = true;
    }
    fetchLeadStats();
    // Refresh stats every 30 seconds
    const intervalId = setInterval(fetchLeadStats, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const fetchLeadStats = async () => {
    try {
      const res = await api.get('/telecaller-leads/stats');
      const statsMap = {};
      res.data.forEach(stat => {
        statsMap[stat._id] = stat;
      });
      setLeadStats(statsMap);
    } catch (err) {
      console.error('Failed to fetch lead stats:', err);
    }
  };

  const handleClearLeads = (user) => {
    setSelectedUser(user);
    setShowClearLeadsModal(true);
  };

  const confirmClearLeads = async () => {
    if (!selectedUser) return;
    try {
      setIsClearingLeads(true);
      const uid = selectedUser._id || selectedUser.id;
      if (!uid) throw new Error("User ID is missing");
      
      const res = await api.delete(`/telecaller-leads/assigned/${uid}`);
      setToast({ show: true, message: res.data.message || "Leads cleared successfully", variant: "success" });
      setShowClearLeadsModal(false);
      fetchLeadStats();
    } catch (e) {
      console.error("Failed to clear leads:", e);
      setToast({ show: true, message: "Failed to clear leads", variant: "danger" });
    } finally {
      setIsClearingLeads(false);
    }
  };

  const handleViewLeads = async (user) => {
    setSelectedUser(user);
    setShowViewLeadsModal(true);
    setIsViewingLeadsLoading(true);
    setViewLeadsData([]);
    try {
      const uid = user._id || user.id;
      const res = await api.get(`/telecaller-leads/assigned/${uid}`);
      if (Array.isArray(res.data)) {
        setViewLeadsData(res.data);
      } else {
        throw new Error("Invalid response from server. Did you restart the backend?");
      }
    } catch (e) {
      console.error("Failed to fetch user leads:", e);
      setToast({ show: true, message: "Failed to load leads. Please ensure the backend server has been restarted.", variant: "danger" });
      setViewLeadsData([]);
    } finally {
      setIsViewingLeadsLoading(false);
    }
  };

  // Filter to only show telecallers and related roles for management
  const telecallers = users.filter(u => {
    const role = String(u.userGroup || '').toLowerCase().trim();
    if (u.deleted) return false;
    
    // Exclude only the top-level system roles
    const isRestricted = role === 'admin' || role === 'hr';
    
    // Include Telecallers, BDMs, and ALL variations of TL roles (Telecaller TL, Team Leader, etc.)
    const isTargetRole = 
      role === 'user' || 
      role === 'bdm' || 
      role.includes('tl') || 
      role.includes('tele') || 
      role.includes('leader');
    
    return isTargetRole && !isRestricted;
  });

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Lead Management & Assignment</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Broadly assign leads and track performance indicators for each telecaller.
          </p>
        </div>
      </HeaderBar>

      <div className="row">
        <div className="col-lg-5">
          <GlassPanel>
            {['admin', 'teamleader', 'team leader'].includes(String(currentUser?.userGroup || '').toLowerCase().trim()) ? (
              <AssignLeadsForm users={users} onLeadsAssigned={fetchLeadStats} />
            ) : (
                <div className="text-center py-4">
                    <h6 className="text-muted">Lead assignment is restricted to Admins and Team Leaders.</h6>
                </div>
            )}
          </GlassPanel>
        </div>

        <div className="col-lg-7">
          <GlassPanel>
            <h5 className="mb-4 fw-bold">📈 Telecaller Performance & Lead Clearing</h5>
            <Table responsive bordered hover size="sm">
              <thead className="bg-light">
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th className="text-center">Total Assigned</th>
                  <th className="text-center">Called Total</th>
                  <th className="text-center">Remaining</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {telecallers.map(user => (
                  <tr key={user.id || user._id}>
                    <td>
                      <div className="fw-bold">{user.username}</div>
                    </td>
                    <td>
                      <Badge bg="secondary" style={{ fontSize: '0.7rem' }}>{user.userGroup}</Badge>
                    </td>
                    <td className="text-center">
                      <Badge bg="primary" pill>{leadStats[user.id || user._id]?.totalAssigned || 0}</Badge>
                    </td>
                    <td className="text-center">
                      <Badge bg="success" pill>{leadStats[user.id || user._id]?.calledTotal || 0}</Badge>
                    </td>
                    <td className="text-center">
                      <Badge bg={(leadStats[user.id || user._id]?.uncalledRemaining || 0) > 0 ? 'warning' : 'secondary'} pill>
                        {leadStats[user.id || user._id]?.uncalledRemaining || 0}
                      </Badge>
                    </td>
                    <td className="text-end text-nowrap">
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        className="me-2"
                        onClick={() => handleViewLeads(user)}
                      >
                        <i className="bi bi-eye" /> View
                      </Button>
                      <Button 
                        variant="outline-danger" 
                        size="sm"
                        onClick={() => handleClearLeads(user)}
                        disabled={!['admin', 'teamleader', 'team leader'].includes(String(currentUser?.userGroup || '').toLowerCase().trim())}
                      >
                        <i className="bi bi-eraser" /> Clear
                      </Button>
                    </td>
                  </tr>
                ))}
                {telecallers.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-4 text-muted">No telecallers found.</td>
                  </tr>
                )}
              </tbody>
            </Table>
          </GlassPanel>
        </div>
      </div>

      {/* Clear Leads Modal */}
      <Modal show={showClearLeadsModal} onHide={() => setShowClearLeadsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Clear Leads</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to clear <strong>all leads</strong> assigned to <strong>{selectedUser?.username}</strong>? This action will permanently delete these lead assignments.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowClearLeadsModal(false)} disabled={isClearingLeads}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmClearLeads} disabled={isClearingLeads}>
            {isClearingLeads ? "Clearing..." : "Clear All Leads"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* View Leads Modal */}
      <Modal show={showViewLeadsModal} onHide={() => setShowViewLeadsModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Assigned Leads for {selectedUser?.username}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: '60vh', overflowY: 'auto', padding: '0' }}>
          {isViewingLeadsLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : viewLeadsData.length === 0 ? (
            <div className="text-center py-5 text-muted">
              No leads assigned to this user.
            </div>
          ) : (
            <Table responsive hover size="sm" className="mb-0">
              <thead className="bg-light sticky-top">
                <tr>
                  <th className="px-3">Phone Number</th>
                  <th>Client / Company</th>
                  <th>State</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {viewLeadsData.map(lead => (
                  <tr key={lead._id}>
                    <td className="fw-bold px-3">{lead.phoneNumber}</td>
                    <td>
                      <div>{lead.clientName || 'N/A'}</div>
                      <div className="small text-muted">{lead.companyName}</div>
                    </td>
                    <td>{lead.state || 'N/A'}</td>
                    <td>
                      <Badge bg={lead.status === 'called' ? 'success' : lead.status === 'picked' ? 'warning' : 'secondary'}>
                        {lead.status || 'uncalled'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowViewLeadsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <ToastContainer position="top-end" className="p-3" style={{ zIndex: 1085 }}>
        <Toast bg={toast.variant} onClose={() => setToast({ ...toast, show: false })} show={toast.show} delay={3000} autohide>
          <Toast.Body className="text-white">{toast.message}</Toast.Body>
        </Toast>
      </ToastContainer>
    </Page>
  );
};

export default AssignLeads;
