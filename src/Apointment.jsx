import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import 'bootstrap/dist/css/bootstrap.min.css';
import styled from 'styled-components';
import useUser from './user/useUser';
import {
  fetchAppointments,
  updateAppointment
} from './store/appointmentsSlice';
import { fetchBdmUsers } from './store/usersSlice';
import socketService from './services/socketService';
import api from './api/axios';
import toast from 'react-hot-toast';
import ConfirmationModal from './components/common/ConfirmationModal';
import useBulkSelection from './hooks/useBulkSelection';
import BulkActionBar from './components/common/BulkActionBar';
import { Form } from 'react-bootstrap';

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

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: 8px;
  @media (min-width: 768px) { grid-template-columns: repeat(4, 1fr); }
`;

const StatCard = styled.div`
  position: relative;
  border-radius: 18px;
  padding: 14px 14px 12px;
  color: #0b1220;
  font-weight: 700;
  box-shadow: 0 10px 22px rgba(15, 23, 42, 0.16);
  overflow: hidden;
  background: ${p => {
    switch (p.$variant) {
      case 'total':
        return 'linear-gradient(135deg, #a7f3d0, #6ee7b7)';
      case 'met':
        return 'linear-gradient(135deg, #e9d5ff, #c4b5fd)';
      case 'notMet':
        return 'linear-gradient(135deg, #fee2e2, #fecaca)';
      case 'signed':
        return 'linear-gradient(135deg, #fef3c7, #fde68a)';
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
    opacity: 0.7;
    pointer-events: none;
  }
`;

const StatTopRow = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
`;

const StatIconCircle = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 800;
  color: rgba(15, 23, 42, 0.85);
`;

const StatTrend = styled.div`
  font-size: 0.75rem;
  font-weight: 600;
  color: ${p => (p.$negative ? '#b91c1c' : '#15803d')};
  display: flex;
  align-items: center;
  gap: 4px;
`;

const StatLabel = styled.div`
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(15, 23, 42, 0.75);
  margin-bottom: 1px;
`;

const StatValue = styled.div`
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin-bottom: 6px;
`;

const StatSparkline = styled.div`
  position: relative;
  height: 22px;
  width: 100%;
  margin-top: 0;
  svg {
    width: 100%;
    height: 100%;
  }
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  overflow: hidden;
  border-radius: 12px;
  background: #fff;

  thead th {
    background: rgba(163,230,53,0.15);
    color: #14532d;
    font-weight: 700;
    border-bottom: 1px solid rgba(163,230,53,0.35);
  }
  th, td {
    padding: 12px;
    vertical-align: middle;
    border-top: 1px solid rgba(163,230,53,0.15);
    color: #0b1220;
    font-size: 14.5px;
  }
  tbody td .text-muted { color: #475569 !important; }
  tbody td .small { color: #475569 !important; }
  tbody td .text-primary { color: #14532d !important; }
  tbody td .text-success { color: #166534 !important; }
  tbody tr:nth-child(even) { background: rgba(0,0,0,0.015); }
  tbody tr:hover { background: rgba(236,252,203,0.35); }
`;

const Apointment = () => {
  const [loading, setLoading] = useState(false);
  const { currentUser } = useUser();
  const dispatch = useDispatch();

  // Get state from Redux store
  const { items: appointments, loading: appointmentsLoading } = useSelector(state => state.appointments);
  const { bdmUsers } = useSelector(state => state.users);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: () => { } });

  // Filter appointments to show only those created by telecallers
  const telecallerAppointments = appointments.filter(app =>
    app.createdBy?.userGroup === 'user' ||
    (currentUser?.userGroup === 'user' && app.createdBy?._id === currentUser.id)
  );

  const {
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    isSelected,
    isAllSelected,
    isIndeterminate
  } = useBulkSelection(telecallerAppointments);

  useEffect(() => {
    // Fetch telecaller appointments
    dispatch(fetchAppointments({ userGroup: 'user' }));

    // Fetch BDM users for assignment
    dispatch(fetchBdmUsers());
  }, [dispatch]);

  const handleAssignBDM = async (appointmentId, bdmId) => {
    try {
      setLoading(true);
      await dispatch(updateAppointment({
        id: appointmentId,
        data: { assignedBDM: bdmId }
      }));

      // Emit appointment update through socket service
      socketService.emitAppointmentUpdate({
        action: 'updated',
        appointment: { _id: appointmentId, assignedBDM: bdmId },
      });

      // Refresh the list
      dispatch(fetchAppointments({ userGroup: 'user' }));
      toast.success('BDM assigned successfully');
    } catch (error) {
      console.error('Error assigning BDM:', error);
      toast.error('Error assigning BDM');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({
      show: true,
      title: 'Delete Appointment',
      message: 'Are you sure you want to permanently delete this appointment? This action cannot be undone.',
      onConfirm: () => handleDelete(id)
    });
  };

  const handleDelete = async (id) => {
    setConfirmModal(prev => ({ ...prev, show: false }));
    try {
      // Hard delete for admin
      await api.delete(`/appointments/${id}/hard`);
      // Refresh the list
      dispatch(fetchAppointments({ userGroup: 'user' }));
      toast.success('Appointment deleted successfully');
    } catch (error) {
      console.error('Error deleting appointment:', error);
      toast.error('Error deleting appointment: ' + (error.response?.data?.error || error.message));
    }
  };

  const totalAppointments = telecallerAppointments.length;
  const metCount = telecallerAppointments.filter(a => a.met).length;
  const notMetCount = totalAppointments - metCount;
  const signedCount = telecallerAppointments.filter(a => a.signed).length;
  const totalValue = telecallerAppointments.reduce((acc, a) => acc + (a.contractValue || 0), 0);

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Telecaller Appointments</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            View and manage telecaller appointments
          </p>
        </div>
      </HeaderBar>

      <GlassPanel>
        <StatGrid>
          <StatCard $variant="total">
            <StatTopRow>
              <StatIconCircle>
                <span>📞</span>
              </StatIconCircle>
              <StatTrend>
                <span>↗</span>
                <span>+{totalAppointments ? '2.6' : '0.0'}%</span>
              </StatTrend>
            </StatTopRow>
            <StatLabel>Total Calls</StatLabel>
            <StatValue>{totalAppointments.toLocaleString()}</StatValue>
            <StatSparkline>
              <svg viewBox="0 0 100 32" preserveAspectRatio="none">
                <path d="M2 26 L20 18 L40 22 L60 10 L80 16 L98 6" stroke="#047857" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </StatSparkline>
          </StatCard>

          <StatCard $variant="met">
            <StatTopRow>
              <StatIconCircle>
                <span>🤝</span>
              </StatIconCircle>
              <StatTrend>
                <span>↗</span>
                <span>+{metCount ? '1.4' : '0.0'}%</span>
              </StatTrend>
            </StatTopRow>
            <StatLabel>Met</StatLabel>
            <StatValue>{metCount.toLocaleString()}</StatValue>
            <StatSparkline>
              <svg viewBox="0 0 100 32" preserveAspectRatio="none">
                <path d="M2 22 L22 14 L42 18 L62 12 L82 8 L98 14" stroke="#4c1d95" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </StatSparkline>
          </StatCard>

          <StatCard $variant="notMet">
            <StatTopRow>
              <StatIconCircle>
                <span>⏳</span>
              </StatIconCircle>
              <StatTrend $negative={true}>
                <span>↘</span>
                <span>-{notMetCount ? '0.9' : '0.0'}%</span>
              </StatTrend>
            </StatTopRow>
            <StatLabel>Not Met</StatLabel>
            <StatValue>{notMetCount.toLocaleString()}</StatValue>
            <StatSparkline>
              <svg viewBox="0 0 100 32" preserveAspectRatio="none">
                <path d="M2 10 L24 18 L44 12 L64 20 L84 24 L98 18" stroke="#b91c1c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </StatSparkline>
          </StatCard>

          <StatCard $variant="signed">
            <StatTopRow>
              <StatIconCircle>
                <span>✅</span>
              </StatIconCircle>
              <StatTrend>
                <span>↗</span>
                <span>+{signedCount ? '3.2' : '0.0'}%</span>
              </StatTrend>
            </StatTopRow>
            <StatLabel>Signed</StatLabel>
            <StatValue>{signedCount.toLocaleString()}</StatValue>
            <StatSparkline>
              <svg viewBox="0 0 100 32" preserveAspectRatio="none">
                <path d="M2 24 L20 16 L40 20 L60 8 L80 14 L98 10" stroke="#92400e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </StatSparkline>
          </StatCard>
        </StatGrid>
      </GlassPanel>

      {appointmentsLoading || loading ? (
        <div className="alert alert-info">Loading appointments...</div>
      ) : (
        <GlassPanel>
          <StyledTable>
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <Form.Check
                    type="checkbox"
                    checked={isAllSelected}
                    ref={input => {
                      if (input) input.indeterminate = isIndeterminate;
                    }}
                    onChange={selectAll}
                  />
                </th>
                <th>Client</th>
                <th>Company</th>
                <th>Date</th>
                <th>Met</th>
                <th>Signed</th>
                <th>Contract Value</th>
                <th>Assign BDM</th>
                {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && <th>Created By / Assigned BDM</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {telecallerAppointments.map(app => (
                <tr key={app._id || app.id}>
                  <td>
                    <Form.Check
                      type="checkbox"
                      checked={isSelected(app._id || app.id)}
                      onChange={() => toggleSelect(app._id || app.id)}
                    />
                  </td>
                  <td>{app.client}</td>
                  <td>{app.companyName || '-'}</td>
                  <td>{app.date ? new Date(app.date).toLocaleDateString() : ''}</td>
                  <td>{app.met ? '✅' : '❌'}</td>
                  <td>{app.signed ? '✅' : '❌'}</td>
                  <td>Rs{app.contractValue}</td>
                  <td>
                    {(currentUser?.userGroup === 'user' || currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && (
                      <select
                        className="form-select"
                        value={app.assignedBDM?._id || app.assignedBDM || ''}
                        onChange={(e) => handleAssignBDM(app._id, e.target.value)}
                      >
                        <option value="">Select BDM</option>
                        {bdmUsers.map((user) => (
                          <option key={user._id} value={user._id}>
                            {user.username} ({user.userGroup})
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && (
                    <td>
                      <div>Created: {app.createdBy && typeof app.createdBy === 'object'
                        ? app.createdBy.username
                        : (typeof app.createdBy === 'string'
                          ? 'User ID: ' + app.createdBy
                          : 'Unknown User')}</div>
                      {app.assignedBDM?.username && (
                        <div>Assigned: {app.assignedBDM.username}</div>
                      )}
                    </td>
                  )}
                  <td>
                    {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') ? (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteClick(app._id)}
                      >
                        Delete
                      </button>
                    ) : (
                      // Telecaller users don't see any button
                      <></>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledTable>
        </GlassPanel>
      )}
      <GlassPanel>
        <h5 className="mb-0">Total Contract Value: Rs{totalValue.toLocaleString()}</h5>
      </GlassPanel>

      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmModal.show}
        onClose={() => setConfirmModal({ ...confirmModal, show: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
      />

      <BulkActionBar
        count={selectedIds.length}
        onClear={clearSelection}
        actions={[
          {
            label: 'Delete',
            variant: 'danger',
            icon: 'fas fa-trash',
            onClick: async () => {
              if (window.confirm(`Delete ${selectedIds.length} appointments?`)) {
                try {
                  await api.delete('/appointments/bulk-delete', { data: { ids: selectedIds } });
                  toast.success('Appointments deleted');
                  clearSelection();
                  dispatch(fetchAppointments({ userGroup: 'user' }));
                } catch (err) {
                  toast.error('Failed to delete appointments');
                }
              }
            }
          }
        ]}
      />
    </Page>
  );
};

export default Apointment;