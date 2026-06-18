
// Call.jsx
import React, { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import api from './api/axios';
import useUser from './user/useUser';
import { Badge, Modal, Button } from 'react-bootstrap';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import ConfirmationModal from './components/common/ConfirmationModal';

// SIP Modular Components
import { useSIP } from './hooks/useSIP';
import SipSettings from './components/sip/SipSettings';
import SipDialer from './components/sip/SipDialer';
import SipAudio from './components/sip/SipAudio';

// Dashboard styled-components wrappers (visual only)
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #f8fafc;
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
  background: linear-gradient(90deg, #166534, #15803d, #3f6212);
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
  margin-bottom: 12px;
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

function Call() {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [logoutReason, setLogoutReason] = useState('');
  const [existingCallInfo, setExistingCallInfo] = useState(null);
  const [showCallInfoModal, setShowCallInfoModal] = useState(false);
  const [leadDetails, setLeadDetails] = useState({
    client: '', companyName: '', category: '', mobileNumber: '', alternateNumber: '',
    designation: '', landmark: '', address: '', pinNumber: '', notes: '', assignedBDM: '',
    state: '', industryType: ''
  });
  const [pendingLeadId, setPendingLeadId] = useState(null);
  const skipSearchRef = useRef(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [showTasks, setShowTasks] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [bdmList, setBdmList] = useState([]);
  const [loadingBDMs, setLoadingBDMs] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    title: '',
    message: '',
    onConfirm: () => { }
  });
  const [dialedNumber, setDialedNumber] = useState('');
  const [isShuffling, setIsShuffling] = useState(false);
  const searchTimeoutRef = useRef(null);

  const navigate = useNavigate();
  const { logout: userLogout, currentUser } = useUser();

  const userRole = localStorage.getItem('userGroup')?.toLowerCase();
  // 'user' is the userGroup for Telecallers, 'customer-support' is for Customer Support
  const allowedSipRoles = ['user', 'hr', 'customer-support', 'admin', 'teamleader', 'telecaller-tl'];
  const canUseSip = allowedSipRoles.includes(userRole);

  const TASKS_URL = '/tasks';

  const fields = [
    { key: 'client', placeholder: 'Client Name' },
    { key: 'companyName', placeholder: 'Company Name' },
    { key: 'category', placeholder: 'Category' },
    { key: 'mobileNumber', placeholder: 'Mobile Number' },
    { key: 'alternateNumber', placeholder: 'Alternate Number' },
    { key: 'designation', placeholder: 'Designation' },
    { key: 'state', placeholder: 'State' },
    { key: 'industryType', placeholder: 'Industry Type' },
    { key: 'landmark', placeholder: 'Landmark' },
    { key: 'address', placeholder: 'Address' },
    { key: 'pinNumber', placeholder: 'Pin Number' },
  ];

  // SIP Hook
  const {
    isRegistered,
    registrationStatus,
    activeCallStatus,
    incomingCall,
    remoteStream,
    connect,
    makeCall,
    hangup,
    transferCall,
    toggleMute,
    clearAllRegistrations
  } = useSIP();

  // Fetch BDM list on component mount
  useEffect(() => {
    fetchBDMList();
  }, []);

  const fetchBDMList = async () => {
    setLoadingBDMs(true);
    try {
      const res = await api.get('/users');
      // Filter users to get only BDMs (userGroup === 'bdm')
      const bdms = res.data.filter(user => user.userGroup === 'bdm');
      setBdmList(bdms);
    } catch (err) {
      console.error('Error fetching BDM list:', err);
    } finally {
      setLoadingBDMs(false);
    }
  };

  // Auto-Search Lead details when a valid mobile number is dialled or incoming
  const searchLeadByPhone = async (phone) => {
    if (!phone || skipSearchRef.current) {
      skipSearchRef.current = false; // reset for next manual change
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) return;

    // Use last 10 digits for robust backend search matching
    const searchNumber = cleanPhone.slice(-10);

    try {
      const res = await api.get(`/appointments/search?phone=${encodeURIComponent(searchNumber)}`);
      if (res.data) {
        toast.success(`Found existing details for ${phone}`);
        setLeadDetails(prev => ({
          ...prev,
          client: res.data.client || prev.client,
          companyName: res.data.companyName || prev.companyName,
          category: res.data.category || prev.category,
          mobileNumber: phone, // explicitly set it
          alternateNumber: res.data.alternateNumber || prev.alternateNumber,
          designation: res.data.designation || prev.designation,
          landmark: res.data.landmark || prev.landmark,
          address: res.data.address || prev.address,
          pinNumber: res.data.pinNumber || prev.pinNumber,
          notes: res.data.notes || prev.notes,
        }));
      }
    } catch (err) {
      if (err.response?.status !== 404) {
        console.error('Error searching lead format:', err);
      }
    }
  };

  // Debounced search when dialer number changes manually
  useEffect(() => {
    setLeadDetails(prev => ({ ...prev, mobileNumber: dialedNumber }));
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      if (dialedNumber && dialedNumber.replace(/\D/g, '').length >= 10) {
        searchLeadByPhone(dialedNumber);
      }
    }, 800); // 800ms debounce
    return () => clearTimeout(searchTimeoutRef.current);
  }, [dialedNumber]);

  // Handle incoming SIP caller ID mapping
  useEffect(() => {
    if (incomingCall && incomingCall.callerId) {
      const number = incomingCall.callerId;
      console.log('📞 SIP Inbound Detected:', number);
      setDialedNumber(number);
      searchLeadByPhone(number);
    }
  }, [incomingCall]);

  const handleShuffle = async () => {
    setIsShuffling(true);
    try {
      const res = await api.get('/telecaller-leads/shuffle');
      if (res.data?.success && res.data.phoneNumber) {
        skipSearchRef.current = true; // Don't trigger search on our and shuffle data

        setDialedNumber(res.data.phoneNumber);
        setPendingLeadId(res.data.id);

        // Fully reset and populate with fresh lead data
        setLeadDetails({
          client: res.data.clientName || '',
          companyName: res.data.companyName || '',
          category: '', // Reset category for new leads
          mobileNumber: res.data.phoneNumber,
          alternateNumber: '',
          designation: res.data.designation || '',
          state: res.data.state || '',
          industryType: res.data.industryType || '',
          landmark: '',
          address: '',
          pinNumber: '',
          notes: '',
          assignedBDM: ''
        });

        toast.success('Loaded next uncalled lead!');
      }
    } catch (err) {
      console.error('Shuffle failed:', err);
      if (err.response?.status === 404) {
        toast.error('No more uncalled leads available! You have completed your list.');
      } else {
        toast.error('Failed to shuffle leads.');
      }
    } finally {
      setIsShuffling(false);
    }
  };

  // Fetch Tasks
  useEffect(() => {
    fetchTasks();
  }, []);

  const connectionAttempted = useRef(false);

  // Auto-connect and configuration is now handled automatically by useSIP hook
  // We keep the check for currentUser just for logging if needed, but remove the manual connect call
  useEffect(() => {
    if (currentUser) {
      console.log("SIP Status: User session active", {
        ext: currentUser.sipExtension,
        user: currentUser.sipUsername
      });
    }
  }, [currentUser]);

  const fetchTasks = async () => {
    try {
      const res = await api.get(TASKS_URL);
      setTasks(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching tasks:', err.response?.data || err.message);
    }
  };

  const handleSaveLead = async () => {
    try {
      // Find the selected BDM user object
      const selectedBDM = bdmList.find(bdm => bdm._id === leadDetails.assignedBDM);

      // Create appointment payload with lead details
      const payload = {
        ...leadDetails,
        // Add BDM information to notes if BDM is selected
        notes: leadDetails.assignedBDM
          ? `${leadDetails.notes ? leadDetails.notes + '\n\n' : ''}Assigned to BDM: ${selectedBDM?.username || 'Unknown BDM'}`
          : leadDetails.notes,
        assignedBDM: leadDetails.assignedBDM || null, // Add assignedBDM field
        date: new Date().toISOString(),
        met: false,
        signed: false,
        contractValue: 0,
        clearancePending: false,
        follow: false
      };

      // Save appointment to database
      await api.post('/appointments', payload);

      // If this came from a telecaller lead shuffle, mark it as called
      if (pendingLeadId) {
        try {
          await api.patch(`/telecaller-leads/mark-called/${pendingLeadId}`);
          setPendingLeadId(null);
        } catch (err) {
          const errorMsg = err.response?.data?.error || 'Failed to mark lead as called';
          console.error('Failed to mark lead as called:', errorMsg);
          toast.error(errorMsg);
        }
      }

      // Send WhatsApp message to the lead
      if (leadDetails.mobileNumber) {
        try {
          await api.post('/send-whatsapp', {
            phone: leadDetails.mobileNumber,
            message: `Hello ${leadDetails.client}, \n\nThis is to confirm your appointment with ${leadDetails.companyName}.\n\nBest regards, \nYour CRM Team`
          });
        } catch (whatsappError) {
          console.error('Failed to send WhatsApp message:', whatsappError);
        }
      }

      setSaveStatus('Appointment saved successfully and WhatsApp message sent!');

      // Navigate to live location page after a short delay
      setTimeout(() => {
        navigate('/livelocation');
      }, 2000);

    } catch (err) {
      console.error('Save lead error:', err);
      setSaveStatus('Failed to save appointment.');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(false);
    setLogoutReason('');
    userLogout();
    navigate('/login');
  };
  const handleNext = () => navigate('/livelocation');

  const handleTaskStatusChange = async (taskId, status) => {
    try {
      await api.patch(`${TASKS_URL}/${taskId}`, { status });
      fetchTasks();
      toast.success(`Task marked as ${status}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update task status');
    }
  };

  const handleDeleteTaskClick = (taskId) => {
    setConfirmModal({
      show: true,
      title: 'Delete Task',
      message: 'Are you sure you want to delete this task?',
      onConfirm: () => handleDeleteTask(taskId)
    });
  };

  const handleDeleteTask = async (taskId) => {
    setConfirmModal(prev => ({ ...prev, show: false }));
    try {
      await api.delete(`${TASKS_URL}/${taskId}`);
      fetchTasks();
      toast.success('Task deleted successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete task');
    }
  };

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Call Center</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Dial, track and manage calls directly from the browser using CloudConnect PBX
          </p>
        </div>
      </HeaderBar>

      <div className="container-fluid my-2">
        <div className="row">

          {/* Left Column: SIP Settings and Dialer conditionally shown */}
          {canUseSip && (
            <div className="col-md-5">
              <SipSettings
                isRegistered={isRegistered}
                registrationStatus={registrationStatus}
                extension={currentUser?.sipExtension}
                onResetRegistrations={clearAllRegistrations}
              />

              <SipDialer
                isRegistered={isRegistered}
                registrationStatus={registrationStatus}
                activeCallStatus={activeCallStatus}
                makeCall={async (num) => {
                  await makeCall(num);
                  // Mark as called when user actually clicks Call
                  if (pendingLeadId) {
                    try {
                      await api.patch(`/telecaller-leads/mark-called/${pendingLeadId}`);
                      setPendingLeadId(null);
                    } catch (e) {
                      const errorMsg = e.response?.data?.error || 'Failed to update lead status';
                      console.error('Failed to mark lead called on dial:', errorMsg);
                      // Only show toast if it's a validation error (403)
                      if (e.response?.status === 403) {
                        toast.error(errorMsg);
                      }
                    }
                  }
                }}
                hangup={hangup}
                transferCall={transferCall}
                toggleMute={toggleMute}
                incomingCall={incomingCall}
                onNumberChange={setDialedNumber}
                externalNumber={dialedNumber}
              />

              <div className="mt-3">
                <GradientButton
                  className="w-100 py-3 d-flex align-items-center justify-content-center gap-2"
                  onClick={handleShuffle}
                  disabled={isShuffling || !!activeCallStatus}
                  style={{ fontSize: '1.1rem' }}
                >
                  <span style={{ fontSize: '1.5rem' }}>🎲</span>
                  {isShuffling ? 'Shuffling...' : 'Shuffle Next Lead'}
                </GradientButton>
                <div className="text-center mt-2 text-muted small">
                  Pulls an assigned, uncalled number directly into the dialer.
                </div>
              </div>
            </div>
          )}

          {/* Right Column: Lead Details Form */}
          <div className={canUseSip ? "col-md-7" : "col-md-12"}>
            <GlassPanel>
              <div className="mb-3">
                <h5 className="mb-0" style={{ color: '#000' }}>📝 Lead Details</h5>
              </div>
              <div>
                <div className="row g-3">
                  {fields.map(({ key, placeholder }) => (
                    <div className="col-md-6" key={key}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder={placeholder}
                        value={leadDetails[key]}
                        onChange={(e) => setLeadDetails(prev => ({ ...prev, [key]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <div className="col-12">
                    <textarea
                      className="form-control"
                      placeholder="Notes"
                      rows="3"
                      value={leadDetails.notes}
                      onChange={(e) => setLeadDetails(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <select
                      className="form-select"
                      value={leadDetails.assignedBDM}
                      onChange={(e) => setLeadDetails(prev => ({ ...prev, assignedBDM: e.target.value }))}
                    >
                      <option value="">Select BDM</option>
                      {bdmList.map((bdm) => (
                        <option key={bdm._id} value={bdm._id}>
                          {bdm.username}
                        </option>
                      ))}
                    </select>
                    {loadingBDMs && <div className="small text-muted mt-1">Loading BDMs...</div>}
                  </div>
                  <div className="col-md-6">
                    <button
                      className="btn btn-success w-100"
                      onClick={handleSaveLead}
                      disabled={!leadDetails.client || !leadDetails.companyName}
                      style={{ color: '#000000', fontWeight: '700' }}
                    >
                      💾 Save Lead
                    </button>
                  </div>
                </div>
                {saveStatus && (
                  <div className={`alert mt-3 ${saveStatus.includes('success') ? 'alert-success' : 'alert-danger'}`}>
                    {saveStatus}
                  </div>
                )}
              </div>
            </GlassPanel>
          </div>
        </div>

        {/* Tasks Panel */}
        <div className="row mt-3">
          <div className="col-12">
            <GlassPanel>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0" style={{ color: '#000' }}>📋 Tasks</h5>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setShowTasks(!showTasks)}
                >
                  {showTasks ? 'Hide Tasks' : 'Show Tasks'}
                </button>
              </div>
              {showTasks && (
                <div>
                  {tasks.length === 0 ? (
                    <div className="text-center text-muted py-3">
                      No tasks available
                    </div>
                  ) : (
                    <div className="row">
                      {tasks.map((task) => (
                        <div className="col-md-6 mb-3" key={task._id}>
                          <div className="card border-left-primary">
                            <div className="card-body">
                              <div className="d-flex justify-content-between align-items-start">
                                <div>
                                  <h6 className="card-title">{task.title}</h6>
                                  <p className="card-text text-muted small">{task.description}</p>
                                  <Badge bg={task.status === 'completed' ? 'success' : task.status === 'in_progress' ? 'warning' : 'secondary'}>
                                    {task.status}
                                  </Badge>
                                </div>
                                <div className="dropdown">
                                  <button className="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                                    Actions
                                  </button>
                                  <ul className="dropdown-menu">
                                    <li>
                                      <button
                                        className="dropdown-item"
                                        onClick={() => handleTaskStatusChange(task._id, 'completed')}
                                      >
                                        Mark Complete
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        className="dropdown-item"
                                        onClick={() => handleTaskStatusChange(task._id, 'in_progress')}
                                      >
                                        Mark In Progress
                                      </button>
                                    </li>
                                    <li><hr className="dropdown-divider" /></li>
                                    <li>
                                      <button
                                        className="dropdown-item text-danger"
                                        onClick={() => handleDeleteTaskClick(task._id)}
                                      >
                                        Delete
                                      </button>
                                    </li>
                                  </ul>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </GlassPanel>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="row mt-3">
          <div className="col-12 d-flex justify-content-between">
            <button className="btn btn-outline-secondary" onClick={() => setShowLogoutModal(true)}>
              🚪 Logout
            </button>
            <GradientButton onClick={handleNext}>
              📍 Go to Live Location →
            </GradientButton>
          </div>
        </div>

        {/* Logout Confirmation Modal */}
        <Modal show={showLogoutModal} onHide={() => setShowLogoutModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Confirm Logout</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>Are you sure you want to logout?</p>
            <div className="mb-3">
              <label className="form-label">Reason for logout (optional):</label>
              <textarea
                className="form-control"
                rows="3"
                value={logoutReason}
                onChange={(e) => setLogoutReason(e.target.value)}
                placeholder="Enter reason..."
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowLogoutModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleLogout} style={{ color: '#000000', fontWeight: '700' }}>
              Logout
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Call Info Modal */}
        <Modal show={showCallInfoModal} onHide={() => setShowCallInfoModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Existing Call Information</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {existingCallInfo && (
              <div>
                <p><strong>Phone:</strong> {existingCallInfo.phoneNumber}</p>
                <p><strong>Person:</strong> {existingCallInfo.personName}</p>
                <p><strong>Company:</strong> {existingCallInfo.companyName}</p>
                <p><strong>Last Call:</strong> {format(new Date(existingCallInfo.callTime), 'PPpp')}</p>
                <p><strong>Duration:</strong> {existingCallInfo.duration} seconds</p>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCallInfoModal(false)}>
              Close
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Confirmation Modal */}
        <ConfirmationModal
          show={confirmModal.show}
          onClose={() => setConfirmModal({ ...confirmModal, show: false })}
          onConfirm={confirmModal.onConfirm}
          title={confirmModal.title}
          message={confirmModal.message}
        />
      </div>
    </Page>
  );
}

export default Call;
