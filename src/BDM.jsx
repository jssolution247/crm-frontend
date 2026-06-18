import React, { useState, useEffect, Fragment } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import 'bootstrap/dist/css/bootstrap.min.css';
import styled from 'styled-components';
import LeadForm from './pages/LeadForm';
import useUser from './user/useUser';
import BDMTracker from './BDMTracker';
import {
  fetchAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  setFilter as setAppointmentFilter
} from './store/appointmentsSlice';
import { fetchBdmUsers } from './store/usersSlice';
import socketService from './services/socketService';
import api from './api/axios';
import ExcelJS from 'exceljs';
import toast from 'react-hot-toast';
import ConfirmationModal from './components/common/ConfirmationModal';



// Styled components to match dashboard design
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #f8fafc;
`;

// ... (skipping styled components lines 27-279 if possible, but replace_file_content needs contiguous block. 
// Actually I can use StartLine/EndLine to target specific blocks. 

// Let's split this into smaller chunks for safer editing.)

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

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  @media (min-width: 992px) { grid-template-columns: repeat(4, 1fr); }
`;

// Modern metric card styles
const MetricCardWrap = styled.div`
  position: relative;
  border-radius: 20px;
  padding: 18px 18px;
  border: 1px solid rgba(163,230,53,0.35);
  box-shadow: 0 14px 30px rgba(15,23,42,0.18);
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 120px;
  overflow: hidden;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
  background: ${p => {
    switch (p.$variant) {
      case 'total':
        return 'linear-gradient(135deg, #a3e635, #d9f99d)';
      case 'signed':
        return 'linear-gradient(135deg, #fb923c, #fed7aa)';
      case 'met':
        return 'linear-gradient(135deg, #9ca3af, #e5e7eb)';
      case 'pending':
        return 'linear-gradient(135deg, #f97373, #fecaca)';
      case 'followups':
        return 'linear-gradient(135deg, #a855f7, #ddd6fe)';
      case 'pendingAmount':
        return 'linear-gradient(135deg, #a16207, #fed7aa)';
      case 'netSales':
        return 'linear-gradient(135deg, #22c55e, #bbf7d0)';
      case 'totalValue':
        return 'linear-gradient(135deg, #38bdf8, #bae6fd)';
      default:
        return '#ffffff';
    }
  }};

  &::before {
    content: '';
    position: absolute;
    inset: 40% -35% -35% auto;
    background-image:
      radial-gradient(circle at 0 0, rgba(255,255,255,0.6) 0, rgba(255,255,255,0.6) 2px, transparent 2px);
    background-size: 10px 10px;
    opacity: 0.7;
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 18px 40px rgba(15,23,42,0.24);
  }
`;

const MetricLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const MetricTitle = styled.div`
  color: #475569;
  font-weight: 700;
  font-size: 0.9rem;
`;

const MetricValue = styled.div`
  color: #0b1220;
  font-size: 1.0rem;
  font-weight: 800;
  letter-spacing: -0.5px;
`;

const TrendRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const TrendBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  color: ${p => (p.$negative ? '#ef4444' : '#16a34a')};
  background: ${p => (p.$negative ? 'rgba(239,68,68,0.08)' : 'rgba(22,163,74,0.08)')};
`;

const Illustration = styled.div`
  width: 96px;
  height: 96px;
  border-radius: 999px;
  background: radial-gradient(90px 90px at 60% 40%, #eaffd6 0%, #e2f8d0 60%, #ffffff 100%);
  display: grid;
  place-items: center;
  color: #16a34a;
  font-size: 36px;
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
    text-align: center;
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
  tbody tr:hover { background: rgba(236,252,203,0.4); }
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  &:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(34,197,94,0.35); filter: brightness(1.02); }
  &:active { transform: translateY(0); }
  @media (max-width: 576px) {
    width: 100%;
    padding: 10px 12px;
    font-size: 0.95rem;
  }
`;

const ActionsRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  @media (max-width: 576px) {
    width: 100%;
    margin-top: 8px;
    & > * { flex: 1 1 100%; }
  }
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1050;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 0;
`;

const ModalDialogBox = styled.div`
  width: 100%;
  max-width: 95%;
  margin: 0 auto 12px;
  position: relative;
  @media (min-width: 992px) {
    max-width: 1100px;
  }
`;

const ModalActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  width: 100%;
  @media (max-width: 576px) {
    flex-direction: column-reverse;
    & > button { width: 100%; }
  }
`;

const GridContainer = styled.div`
  display: grid;
  grid-template-columns: 260px 1fr 320px;
  gap: 12px;
  align-items: start;
  @media (max-width: 1200px) {
    grid-template-columns: 240px 1fr;
    & > .right-col { grid-column: span 2; }
  }
  @media (max-width: 992px) {
    grid-template-columns: 1fr;
  }
`;

const LeftCol = styled.div``;
const MiddleCol = styled.div``;
const RightCol = styled.div``;

function BDM() {
  const initialEntry = () => ({
    date: new Date().toISOString(),
    client: '',
    companyName: '',
    met: false,
    signed: false,
    contractValue: 0,
    clearancePending: false,
    clearanceAmount: 0,
    follow: false,
    followDate: '',
    renewal: 'fresh',
    assignedBDM: '',
    remark: '' // Add remark field
  });

  const [showForm, setShowForm] = useState(false);
  const [newEntry, setNewEntry] = useState(initialEntry());
  const [bdmFilter, setBdmFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [lastProcessedMonth, setLastProcessedMonth] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const appointmentsPerPage = 15;
  const [companySearch, setCompanySearch] = useState('');

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: () => { } });

  const { currentUser } = useUser();
  const dispatch = useDispatch();

  // Get state from Redux store
  const { items: appointments, filter } = useSelector(state => state.appointments);
  const { bdmUsers } = useSelector(state => state.users);

  // Check if month has changed and process monthly report
  useEffect(() => {
    const checkAndProcessMonthlyReport = async () => {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      // Check if we've already processed this month
      const currentMonthKey = `${currentMonth}-${currentYear}`;
      if (lastProcessedMonth === currentMonthKey) {
        return;
      }

      // Get the previous month
      let previousMonth = currentMonth - 1;
      let previousYear = currentYear;

      if (previousMonth === 0) {
        previousMonth = 12;
        previousYear = currentYear - 1;
      }

      try {
        // Generate report for previous month
        console.log(`Generating monthly report for ${previousMonth}/${previousYear}`);
        const response = await api.post('/appointments/revenue/report', {
          month: previousMonth,
          year: previousYear
        });

        if (response.data.success) {
          console.log(`Monthly report generated for ${previousMonth}/${previousYear}`);
          // Update last processed month
          setLastProcessedMonth(currentMonthKey);
        }
      } catch (error) {
        console.error('Error generating monthly report:', error);
      }
    };

    if (currentUser) {
      checkAndProcessMonthlyReport();
    }
  }, [currentUser, lastProcessedMonth]);

  useEffect(() => {
    if (currentUser) {
      // For BDM users, use the specific BDM route
      if (currentUser.userGroup === 'bdm') {
        dispatch(fetchAppointments({ userGroup: 'bdm' }));
        console.log('Dispatched fetchAppointments for BDM user');
      } else if (currentUser.userGroup === 'admin' || currentUser.userGroup === 'teamleader') {
        dispatch(fetchAppointments({ userGroup: 'admin' }));
        dispatch(fetchBdmUsers());
      } else {
        dispatch(fetchAppointments());
      }
    }
  }, [dispatch, currentUser, bdmFilter]);

  // Debug logging for appointments
  useEffect(() => {
    if (currentUser?.userGroup === 'bdm') {
      console.log('Total appointments:', appointments.length);
      console.log('Created by me:', appointments.filter(a => a.createdBy?._id?.toString() === currentUser?.id?.toString()).length);
      console.log('Assigned to me:', appointments.filter(a => a.assignedBDM?._id?.toString() === currentUser?.id?.toString()).length);
    }
  }, [appointments, currentUser]);

  const handleAddOrUpdate = async () => {
    if (!newEntry.client || !newEntry.date) {
      toast.error('Client and date are required.');
      return;
    }

    if (!newEntry.date || isNaN(Date.parse(newEntry.date))) {
      toast.error('Please enter a valid date and time.');
      return;
    }

    setLoading(true);
    const payload = {
      ...newEntry,
      contractValue: Number(newEntry.contractValue),
      clearanceAmount: Number(newEntry.clearanceAmount),
      assignedBDM: newEntry.assignedBDM || null,
      remark: newEntry.remark || '' // Add remark field
    };

    try {
      if (editingId) {
        await dispatch(updateAppointment({ id: editingId, data: payload }));
        toast.success('Appointment updated successfully');
      } else {
        await dispatch(createAppointment(payload));
        toast.success('Appointment created successfully');
      }

      // Emit appointment update through socket service
      socketService.emitAppointmentUpdate({
        action: editingId ? 'updated' : 'created',
        appointment: payload,
      });

      resetForm();
      dispatch(fetchAppointments({
        userGroup: currentUser?.userGroup, bdmFilter
      }));
    } catch (err) {
      console.error('Error saving appointment:', err);
      toast.error('Error saving appointment');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNewEntry(initialEntry());
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (entry) => {
    setNewEntry({
      client: entry.client,
      companyName: entry.companyName || '',
      date: entry.date, // Keep the full date with time
      met: entry.met,
      signed: entry.signed,
      contractValue: entry.contractValue,
      clearancePending: entry.clearancePending,
      clearanceAmount: entry.clearanceAmount || 0,
      follow: entry.follow,
      renewal: entry.renewal || 'fresh',
      assignedBDM: entry.assignedBDM?._id || '',
      remark: entry.remark || '' // Add remark field
    });
    setEditingId(entry._id);
    setShowForm(true);
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({
      show: true,
      title: 'Delete Appointment',
      message: 'Are you sure to delete this appointment?',
      onConfirm: () => handleDelete(id)
    });
  };

  const handleDelete = async (id) => {
    setConfirmModal(prev => ({ ...prev, show: false }));
    try {
      await dispatch(deleteAppointment(id));
      dispatch(fetchAppointments({ userGroup: currentUser?.userGroup, bdmFilter }));
      toast.success('Appointment deleted successfully');
    } catch (err) {
      console.error('Error deleting appointment:', err);
      toast.error('Error deleting appointment');
    }
  };

  // Filter appointments based on user role and assignments

  // 1. Role Filter
  const roleFilteredAppointments = appointments.filter((a) => {
    // For BDM users, show appointments they created OR appointments assigned to them
    if (currentUser?.userGroup === 'bdm') {
      const createdByUser = (a.createdBy?._id?.toString() === currentUser?.id?.toString()) ||
        (a.createdBy?.toString?.() === currentUser?.id?.toString());
      const assignedToUser = (a.assignedBDM?._id?.toString() === currentUser?.id?.toString()) ||
        (a.assignedBDM?.toString?.() === currentUser?.id?.toString());
      return createdByUser || assignedToUser;
    }

    // For admin and team leaders, apply the selected filter
    if (currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') {
      if (bdmFilter === 'all') return true;
      // Filter by assigned BDM OR created by user
      const assignedToSelectedUser = (a.assignedBDM?._id?.toString() === bdmFilter?.toString()) ||
        (a.assignedBDM?.toString?.() === bdmFilter?.toString());
      const createdBySelectedUser = (a.createdBy?._id?.toString() === bdmFilter?.toString()) ||
        (a.createdBy?.toString?.() === bdmFilter?.toString());
      return assignedToSelectedUser || createdBySelectedUser;
    }

    // For telecaller users, show only appointments they created
    if (currentUser?.userGroup === 'user') {
      return (a.createdBy?._id?.toString() === currentUser?.id?.toString()) ||
        (a.createdBy?.toString?.() === currentUser?.id?.toString());
    }

    return true;
  });

  // 2. Search Filter (Moved up so it applies to stats grouping regardless of Status filter)
  const searchFilteredAppointments = roleFilteredAppointments.filter((a) => {
    // Apply combined company/client search filter
    if (!companySearch) return true;
    const hay1 = (a.companyName || '').toLowerCase();
    const hay2 = (a.client || '').toLowerCase();
    const needle = companySearch.toLowerCase();
    return hay1.includes(needle) || hay2.includes(needle);
  });

  // 3. Status Filter (For Display)
  const filteredAppointments = searchFilteredAppointments.filter((a) => {
    // Apply status filter from Redux
    if (filter === 'all') return true;
    if (filter === 'met') return a.met;
    if (filter === 'notmet') return !a.met;
    if (filter === 'signed') return a.signed;
    if (filter === 'notsigned') return !a.signed;
    if (filter === 'pending') return a.clearancePending;
    if (filter === 'follow') return a.follow;
    if (filter === 'renewal') return a.renewal === 'renewal';
    if (filter === 'fresh') return a.renewal === 'fresh';
    if (filter === 'duplicates') {
      // Show appointments that have duplicate company-client combinations
      const companyKey = (a.companyName || '').trim().toLowerCase();
      const clientKey = (a.client || '').trim().toLowerCase();
      const uniqueKey = `${companyKey}|||${clientKey}`;

      if (!uniqueKey || uniqueKey === '|||') return false;

      // Count how many appointments have this same company-client combination
      const duplicateCount = searchFilteredAppointments.filter(app => {
        const appCompanyKey = (app.companyName || '').trim().toLowerCase();
        const appClientKey = (app.client || '').trim().toLowerCase();
        const appUniqueKey = `${appCompanyKey}|||${appClientKey}`;
        return appUniqueKey === uniqueKey;
      }).length;

      return duplicateCount > 1; // Show if there are duplicates
    }
    return true;
  });

  // Get current month and year
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  // Filter appointments for current month only (for non-cumulative stats)
  const currentMonthAppointments = filteredAppointments.filter(appointment => {
    const appointmentDate = new Date(appointment.date);
    // Match the backend date filtering logic exactly
    const startDate = new Date(currentYear, currentMonth - 1, 1);
    const endDate = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);
    return appointmentDate >= startDate && appointmentDate <= endDate;
  });
  // Previous month range and filtering
  const prevMonthDate = new Date(currentYear, currentMonth - 2, 1);
  const prevStart = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), 1);
  const prevEnd = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1, 0, 23, 59, 59, 999);
  const prevMonthAppointments = filteredAppointments.filter(appointment => {
    const d = new Date(appointment.date);
    return d >= prevStart && d <= prevEnd;
  });

  // Calculate stats based on filtered appointments
  const stats = {
    // Current month stats (only show current month's data)
    total: currentMonthAppointments.length,
    met: currentMonthAppointments.filter((a) => a.met).length,
    notMet: currentMonthAppointments.filter((a) => !a.met).length,
    signed: currentMonthAppointments.filter((a) => a.signed).length,
    sales: currentMonthAppointments
      .filter((a) => a.signed && a.contractValue > 0)  // Add contractValue > 0 filter to match dashboard
      .reduce((sum, a) => {
        // Subtract pending amount from contract value if clearance is pending
        const contractValue = Number(a.contractValue) || 0;
        const clearanceAmount = (a.clearancePending && Number(a.clearanceAmount)) || 0;
        return sum + (contractValue - clearanceAmount);
      }, 0),
    totalValue: currentMonthAppointments
      .filter((a) => a.signed && a.contractValue > 0)  // Add contractValue > 0 filter to match dashboard
      .reduce((sum, a) => sum + Number(a.contractValue || 0), 0),
    // Cumulative stats (show all time data)
    pending: filteredAppointments.filter((a) => a.clearancePending).length,
    follow: filteredAppointments.filter((a) => a.follow).length,
    pendingAmount: (() => {
      // Group appointments by company name AND client name
      const companyGroups = {};



      // USE searchFilteredAppointments (Full History) instead of filteredAppointments (Status Filtered)
      // This ensures we always have the complete history to determine the latest status
      searchFilteredAppointments.forEach(appointment => {
        const companyKey = (appointment.companyName || '').trim().toLowerCase();
        const clientKey = (appointment.client || '').trim().toLowerCase();

        // Create a unique key combining company and client
        const uniqueKey = `${companyKey}|||${clientKey}`;

        if (!uniqueKey || uniqueKey === '|||') return; // Skip if both are empty

        if (!companyGroups[uniqueKey]) {
          companyGroups[uniqueKey] = [];
        }
        companyGroups[uniqueKey].push(appointment);
      });

      // Calculate pending amount using only the latest appointment per company-client combination
      let totalAdjustedPending = 0;

      Object.values(companyGroups).forEach(appointments => {
        // Sort by date to get the most recent appointment - INCLUDE cleared/paid ones
        const sortedAppointments = appointments
          .sort((a, b) => new Date(b.date) - new Date(a.date));

        // Only count the most recent appointment's pending amount
        if (sortedAppointments.length > 0) {
          const latestAppointment = sortedAppointments[0];
          // Only add if the LATEST appointment is actually pending
          if (latestAppointment.clearancePending) {
            totalAdjustedPending += Number(latestAppointment.clearanceAmount) || 0;
          }
        }
      });

      // Also add pending amounts from appointments without company/client names
      const noKeyPending = searchFilteredAppointments
        .filter(a => {
          const hasCompany = a.companyName && a.companyName.trim();
          const hasClient = a.client && a.client.trim();
          return !hasCompany && !hasClient;
        })
        .filter(a => a.clearancePending)
        .reduce((sum, a) => sum + Number(a.clearanceAmount || 0), 0);

      return totalAdjustedPending + noKeyPending;
    })(),
    rawPendingAmount: searchFilteredAppointments
      .filter((a) => a.clearancePending)
      .reduce((sum, a) => sum + Number(a.clearanceAmount || 0), 0),
  };

  // Previous month stats for trends
  const prevStats = {
    total: prevMonthAppointments.length,
    signed: prevMonthAppointments.filter(a => a.signed).length,
    pending: prevMonthAppointments.filter(a => a.clearancePending).length,
    met: prevMonthAppointments.filter(a => a.met).length,
  };

  const pctChange = (curr, prev) => {
    if (prev === 0) return null;
    const v = ((curr - prev) / prev) * 100;
    return Math.round(v * 10) / 10; // 1 decimal
  };

  const formatINR = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(n || 0));

  const handleFilterChange = (newFilter) => {
    dispatch(setAppointmentFilter(newFilter));
  };

  // Get selected user details for display
  const getSelectedUserDetails = () => {
    if (bdmFilter === 'all' || !bdmUsers.length) return null;
    return bdmUsers.find(user => user._id === bdmFilter);
  };

  const downloadMonthlyReport = async () => {
    setDownloadingReport(true);
    try {
      console.log('Preparing monthly report for:', reportMonth, reportYear);

      // Create date range for the month
      const startDate = new Date(reportYear, reportMonth - 1, 1);
      const endDate = new Date(reportYear, reportMonth, 0, 23, 59, 59, 999);

      // Filter appointments for the selected month
      const monthlyAppointments = filteredAppointments.filter(appointment => {
        const appointmentDate = new Date(appointment.date);
        return appointmentDate >= startDate && appointmentDate <= endDate;
      });

      // Calculate statistics
      const totalContracts = monthlyAppointments.length;
      const signedAppointments = monthlyAppointments.filter(a => a.signed);

      // Calculate total revenue (sum of all contract values)
      const totalRevenue = signedAppointments.reduce((sum, appointment) => {
        return sum + (Number(appointment.contractValue) || 0);
      }, 0);

      // Calculate net sales (sum of contract values minus pending amounts)
      const netSales = signedAppointments.reduce((sum, appointment) => {
        const contractValue = Number(appointment.contractValue) || 0;
        const clearanceAmount = (appointment.clearancePending && Number(appointment.clearanceAmount)) || 0;
        return sum + (contractValue - clearanceAmount);
      }, 0);

      // Calculate pending amounts
      const pendingAmounts = signedAppointments.reduce((sum, appointment) => {
        return sum + (appointment.clearancePending ? (Number(appointment.clearanceAmount) || 0) : 0);
      }, 0);

      // Calculate total value (sum of all contract values for signed appointments)
      const totalValue = signedAppointments.reduce((sum, appointment) => {
        return sum + (Number(appointment.contractValue) || 0);
      }, 0);

      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Monthly Report');

      // Set column widths
      worksheet.columns = [
        { width: 15 }, // Date
        { width: 25 }, // Client
        { width: 25 }, // Company
        { width: 15 }, // Contract Value
        { width: 15 }, // Status
        { width: 20 }  // Created By
      ];

      // Add title row
      worksheet.addRow([`Monthly Report - ${new Date(0, reportMonth - 1).toLocaleString('default', { month: 'long' })} ${reportYear}`]);
      worksheet.mergeCells('A1:F1');
      worksheet.getCell('A1').font = { bold: true, size: 16 };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };

      // Add report summary
      worksheet.addRow([]);
      worksheet.addRow(['Report Summary']);
      worksheet.getCell('A3').font = { bold: true };

      worksheet.addRow(['Total Contracts', totalContracts]);
      worksheet.addRow(['Total Value', `₹${totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`]);
      worksheet.addRow(['Total Revenue', `₹${totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`]);
      worksheet.addRow(['Pending Amounts', `₹${pendingAmounts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`]);
      worksheet.addRow(['Net Sales', `₹${netSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`]);

      // Style the summary section
      for (let i = 4; i <= 8; i++) {
        worksheet.getCell(`A${i}`).font = { bold: true };
      }

      // Add appointments data header
      worksheet.addRow([]);
      worksheet.addRow(['Appointments Details']);
      worksheet.getCell('A10').font = { bold: true };

      // Add column headers
      const headerRow = ['Date', 'Client', 'Company', 'Contract Value', 'Status', 'Created By'];
      worksheet.addRow(headerRow);

      // Style header row
      const headerRowObj = worksheet.lastRow;
      headerRowObj.font = { bold: true };
      headerRowObj.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };
      headerRowObj.font = {
        bold: true,
        color: { argb: 'FFFFFFFF' }
      };

      // Add appointment data
      monthlyAppointments.forEach(appointment => {
        const status = appointment.signed ? 'Signed' : (appointment.met ? 'Met' : 'Pending');
        const contractValue = appointment.contractValue || 0;
        const createdBy = appointment.createdBy ? appointment.createdBy.username : 'Unknown';

        worksheet.addRow([
          new Date(appointment.date).toLocaleDateString('en-IN'),
          appointment.client,
          appointment.companyName || '-',
          `₹${contractValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
          status,
          createdBy
        ]);
      });

      // Auto-filter for the data
      worksheet.autoFilter = {
        from: 'A11',
        to: `F${11 + monthlyAppointments.length}`
      };

      // Freeze the header rows
      worksheet.views = [
        { state: 'frozen', ySplit: 10 }
      ];

      // Generate Excel file
      const buffer = await workbook.xlsx.writeBuffer();

      // Create download link
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const monthName = new Date(0, reportMonth - 1).toLocaleString('default', { month: 'long' });
      link.setAttribute('download', `monthly_report_${monthName}_${reportYear}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading report:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
        console.error('Response headers:', error.response.headers);
      }
      alert(`Failed to download monthly report: ${error.message}`);
    } finally {
      setDownloadingReport(false);
    }
  };

  const selectedUser = getSelectedUserDetails();

  return (
    <Page>
      {currentUser?.userGroup === 'bdm' && <BDMTracker />
      }
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>BDM Appointments</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Create, track and manage BDM appointments
          </p>
        </div>
        <ActionsRow>
          <GradientButton onClick={() => { resetForm(); setShowForm(true); }}>
            <i className="fas fa-plus me-2"></i>Add Appointment
          </GradientButton>
          {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && (
            <GradientButton onClick={() => setShowReportModal(true)}>
              <i className="fas fa-chart-bar me-2"></i>Report
            </GradientButton>
          )}
          <GradientButton onClick={() => setShowLeadForm(true)}>
            <i className="fas fa-upload me-2"></i>Upload Form
          </GradientButton>
        </ActionsRow>
      </HeaderBar>
      <div className="container my-4 bdm-container">
        <GridContainer>
          <LeftCol></LeftCol>

          <MiddleCol>
            {/* Stats */}
            <GlassPanel>
              <StatGrid>
                <MetricCardWrap $variant="total">
                  <MetricLeft>
                    <MetricTitle>Total</MetricTitle>
                    <MetricValue>{stats.total.toLocaleString()}</MetricValue>
                    <TrendRow>
                      {(() => {
                        const p = pctChange(stats.total, prevStats.total); const neg = p !== null && p < 0; return (
                          <TrendBadge $negative={neg}>
                            {neg ? '▼' : '▲'} {p === null ? '—' : `${Math.abs(p)}%`}
                          </TrendBadge>
                        );
                      })()}
                    </TrendRow>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M16 11C18.209 11 20 9.209 20 7C20 4.791 18.209 3 16 3C13.791 3 12 4.791 12 7C12 9.209 13.791 11 16 11Z" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M8 13C10.209 13 12 11.209 12 9C12 6.791 10.209 5 8 5C5.791 5 4 6.791 4 9C4 11.209 5.791 13 8 13Z" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M2 21V20C2 17.239 4.239 15 7 15H9C11.761 15 14 17.239 14 20V21" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M15 21V20C15 17.791 16.791 16 19 16H19.5" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="signed">
                  <MetricLeft>
                    <MetricTitle>Signed</MetricTitle>
                    <MetricValue>{stats.signed.toLocaleString()}</MetricValue>
                    <TrendRow>
                      {(() => {
                        const p = pctChange(stats.signed, prevStats.signed); const neg = p !== null && p < 0; return (
                          <TrendBadge $negative={neg}>
                            {neg ? '▼' : '▲'} {p === null ? '—' : `${Math.abs(p)}%`}
                          </TrendBadge>
                        );
                      })()}
                    </TrendRow>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M20 7L12 3L4 7L12 11L20 7Z" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M4 7V17L12 21L20 17V7" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M12 11V21" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="met">
                  <MetricLeft>
                    <MetricTitle>Met</MetricTitle>
                    <MetricValue>{stats.met.toLocaleString()}</MetricValue>
                    <TrendRow>
                      {(() => {
                        const p = pctChange(stats.met, prevStats.met); const neg = p !== null && p < 0; return (
                          <TrendBadge $negative={neg}>
                            {neg ? '▼' : '▲'} {p === null ? '—' : `${Math.abs(p)}%`}
                          </TrendBadge>
                        );
                      })()}
                    </TrendRow>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8 12L11 15L16 9" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="12" cy="12" r="9" stroke="#22c55e" strokeWidth="1.5" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="pending">
                  <MetricLeft>
                    <MetricTitle>Pending</MetricTitle>
                    <MetricValue>{stats.pending.toLocaleString()}</MetricValue>
                    <TrendRow>
                      {(() => {
                        const p = pctChange(stats.pending, prevStats.pending); const neg = p !== null && p > 0; return (
                          <TrendBadge $negative={neg}>
                            {neg ? '▲' : '▼'} {p === null ? '—' : `${Math.abs(p)}%`}
                          </TrendBadge>
                        );
                      })()}
                    </TrendRow>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="6" y="7" width="12" height="11" rx="2" stroke="#16a34a" strokeWidth="1.75" />
                      <path d="M9 7V6C9 4.895 9.895 4 11 4H13C14.105 4 15 4.895 15 6V7" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" />
                      <path d="M6 12H18" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="followups">
                  <MetricLeft>
                    <MetricTitle>Followups</MetricTitle>
                    <MetricValue>{stats.follow.toLocaleString()}</MetricValue>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M18 8C18 5.239 15.761 3 13 3H11C8.239 3 6 5.239 6 8V12L4 14V15H20V14L18 12V8Z" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M12 19C12.828 19 13.5 18.328 13.5 17.5H10.5C10.5 18.328 11.172 19 12 19Z" fill="#22c55e" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="pendingAmount">
                  <MetricLeft>
                    <MetricTitle>Pending Amount</MetricTitle>
                    <MetricValue>{formatINR(stats.pendingAmount)}</MetricValue>
                    {stats.rawPendingAmount > stats.pendingAmount && (
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                        Raw Total: {formatINR(stats.rawPendingAmount)}
                      </div>
                    )}
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 3C7.582 3 4 6.582 4 11C4 15.418 7.582 19 12 19C16.418 19 20 15.418 20 11" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" />
                      <path d="M8 11H14C15.657 11 17 9.657 17 8C17 6.343 15.657 5 14 5H9" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" />
                      <path d="M10 15H14" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="netSales">
                  <MetricLeft>
                    <MetricTitle>Net Sales</MetricTitle>
                    <MetricValue>{formatINR(stats.sales)}</MetricValue>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 17L10 11L13 14L20 7" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M20 12V7H15" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M4 20H20" stroke="#a3e635" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>

                <MetricCardWrap $variant="totalValue">
                  <MetricLeft>
                    <MetricTitle>Total Value</MetricTitle>
                    <MetricValue>{formatINR(stats.totalValue)}</MetricValue>
                  </MetricLeft>
                  <Illustration>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M6 18H18" stroke="#16a34a" strokeWidth="1.75" strokeLinecap="round" />
                      <path d="M8 14H14C16.209 14 18 12.209 18 10C18 7.791 16.209 6 14 6H8" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" />
                      <path d="M10 10H14" stroke="#a3e635" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </Illustration>
                </MetricCardWrap>
              </StatGrid>
            </GlassPanel>

            {/* Debug View for Repeated Entries - Helps user see what makes up the total */}
            {filter === 'duplicates' && stats.pendingAmount > 0 && (
              <GlassPanel style={{ marginTop: '10px', padding: '15px' }}>
                <h6 className="mb-3" style={{ color: '#475569' }}>
                  <i className="fas fa-info-circle me-2"></i>
                  Breakdown of Pending Amount ({formatINR(stats.pendingAmount)})
                </h6>
                <div style={{ maxHeight: '200px', overflowY: 'auto', fontSize: '0.9rem' }}>
                  <table className="table table-sm table-borderless">
                    <thead style={{ position: 'sticky', top: 0, background: 'white' }}>
                      <tr>
                        <th>Company / Client</th>
                        <th>Latest Date</th>
                        <th className="text-end">Pending Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const groups = {};
                        filteredAppointments.forEach(app => {
                          const k = `${app.companyName || ''} - ${app.client || ''}`;
                          if (!groups[k]) groups[k] = [];
                          groups[k].push(app);
                        });

                        return Object.entries(groups)
                          .map(([key, apps]) => {
                            const sorted = apps.sort((a, b) => new Date(b.date) - new Date(a.date));
                            const latest = sorted[0];

                            // Calculate Raw Total for this group
                            const rawGroupTotal = apps.reduce((sum, a) => {
                              return sum + (a.clearancePending ? (Number(a.clearanceAmount) || 0) : 0);
                            }, 0);

                            // Calculate Actual Pending (Latest)
                            const actualPending = latest.clearancePending ? (Number(latest.clearanceAmount) || 0) : 0;

                            // Only show if there's a difference (meaning duplicates/cleared history exists)
                            // We want to explain the reduction in pending amount.
                            if (rawGroupTotal <= actualPending) return null;

                            return (
                              <tr key={key}>
                                <td>
                                  {key}
                                  <div className="text-muted small" style={{ fontSize: '0.75rem' }}>
                                    (Raw: {formatINR(rawGroupTotal)})
                                  </div>
                                </td>
                                <td>
                                  {new Date(latest.date).toLocaleDateString()}
                                  {actualPending === 0 && <span className="badge bg-success ms-2">Cleared</span>}
                                </td>
                                <td className="text-end fw-bold">
                                  {actualPending > 0 ? (
                                    <span className="text-danger">{formatINR(actualPending)}</span>
                                  ) : (
                                    <span className="text-success">₹0</span>
                                  )}
                                  <div className="text-muted small" style={{ fontSize: '0.75rem' }}>
                                    Removed: {formatINR(rawGroupTotal - actualPending)}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                          .filter(Boolean);
                      })()}
                    </tbody>
                  </table>
                </div>
              </GlassPanel>
            )}

            {/* Filters below stats */}
            <GlassPanel>
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-3">
                  <label className="form-label fw-bold">Status</label>
                  <select
                    className="form-select"
                    value={filter}
                    onChange={(e) => handleFilterChange(e.target.value)}
                  >
                    <option value="all">All</option>
                    <option value="met">Met</option>
                    <option value="notmet">Not Met</option>
                    <option value="signed">Signed</option>
                    <option value="notsigned">Not Signed</option>
                    <option value="pending">Pending</option>
                    <option value="follow">Followups</option>
                    <option value="duplicates">Repeated Entries</option>
                  </select>
                </div>
                {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && (
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-bold">User</label>
                    <select
                      className="form-select"
                      value={bdmFilter}
                      onChange={(e) => setBdmFilter(e.target.value)}
                    >
                      <option value="all">All Users</option>
                      {Array.from(new Map(
                        appointments.flatMap(a => [
                          a.createdBy?._id && a.createdBy?.username ? [{ id: a.createdBy._id, username: a.createdBy.username }] : [],
                          a.assignedBDM?._id && a.assignedBDM?.username ? [{ id: a.assignedBDM._id, username: a.assignedBDM.username }] : []
                        ]).flat().filter(Boolean).map(u => [u.id, u])
                      ).values()).map(u => (
                        <option key={u.id} value={u.id}>{u.username}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="col-12 col-md-3">
                  <label className="form-label fw-bold">Company or Client</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search company or client"
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                  />
                </div>
              </div>
            </GlassPanel>

            {/* Appointment Table */}
            <GlassPanel>
              <AppointmentTable
                appointments={filteredAppointments}
                handleEdit={handleEdit}
                handleDelete={handleDeleteClick}
                currentUser={currentUser}
                fetchAppointments={() => dispatch(fetchAppointments({ userGroup: currentUser?.userGroup, bdmFilter }))}
                currentPage={currentPage}
                appointmentsPerPage={appointmentsPerPage}
                setCurrentPage={setCurrentPage}
              />
            </GlassPanel>
          </MiddleCol>

          <RightCol className="right-col"></RightCol>
        </GridContainer>

        {showForm && (
          <ModalOverlay
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                resetForm();
              }
            }}
            style={{ paddingTop: 0, alignItems: 'flex-start', display: 'flex' }}
          >
            <ModalDialogBox>
              <div
                className="modal-content border-0"
                style={{
                  border: '1px solid rgba(163,230,53,0.25)',
                  background: 'rgba(255,255,255,0.9)',
                  backdropFilter: 'blur(8px) saturate(140%)',
                  borderRadius: '16px',
                  boxShadow: '0 12px 32px rgba(132,204,22,0.25)',
                  maxHeight: '90vh',
                  overflowY: 'auto'
                }}
              >
                <div
                  className="modal-header d-flex align-items-start"
                  style={{
                    background: 'linear-gradient(135deg, rgba(236,252,203,0.95), rgba(217,249,157,0.9))',
                    borderTopLeftRadius: '16px',
                    borderTopRightRadius: '16px',
                    borderBottom: '1px solid rgba(163,230,53,0.35)'
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge" style={{ backgroundColor: '#22c55e' }}>
                      <i className="fas fa-calendar-plus text-white"></i>
                    </span>
                    <div>
                      <h5 className="modal-title fw-bold mb-0" style={{ color: '#0b1220' }}>{editingId ? 'Edit' : 'Add'} Appointment</h5>
                      <small style={{ color: '#475569' }}>Fill the details below to {editingId ? 'update' : 'create'} an appointment</small>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-close ms-auto"
                    onClick={() => { resetForm(); }}
                  ></button>
                </div>
                <div className="modal-body p-0" style={{ color: '#0b1220' }}>
                  <div className="container-fluid p-3">
                    <AppointmentForm
                      newEntry={newEntry}
                      setNewEntry={setNewEntry}
                      bdmUsers={bdmUsers}
                      currentUser={currentUser}
                      editingId={editingId}
                      loading={loading}
                    />
                  </div>
                </div>
                <div
                  className="modal-footer"
                  style={{
                    background: 'rgba(236,252,203,0.6)',
                    borderTop: '1px solid rgba(163,230,53,0.25)',
                    borderBottomLeftRadius: '16px',
                    borderBottomRightRadius: '16px',
                    display: 'flex',
                    width: '100%'
                  }}
                >
                  <ModalActions>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => { resetForm(); }}
                      style={{ fontWeight: 600 }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn"
                      style={{ backgroundColor: '#22c55e', borderColor: '#16a34a', color: '#ffffff', fontWeight: 700 }}
                      onClick={() => { handleAddOrUpdate(); resetForm(); }}
                      disabled={loading || !newEntry.client || !newEntry.date}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Saving...
                        </>
                      ) : (
                        editingId ? 'Update Appointment' : 'Add Appointment'
                      )}
                    </button>
                  </ModalActions>
                </div>
              </div>
            </ModalDialogBox>
          </ModalOverlay>
        )}

        {showLeadForm && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1050 }}
          >
            <div
              className="bg-white rounded shadow position-relative w-100"
              style={{ maxWidth: 900, width: '95vw', maxHeight: '95vh', overflowY: 'auto', padding: '1.5rem' }}
            >
              <button
                className="btn-close position-absolute top-0 end-0 m-3"
                onClick={() => setShowLeadForm(false)}
              ></button>
              <LeadForm show={showLeadForm} onHide={() => setShowLeadForm(false)} />
            </div>
          </div>
        )}

        {showReportModal && (
          <ModalOverlay
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowReportModal(false);
              }
            }}
            style={{ paddingTop: 0, alignItems: 'flex-start', display: 'flex' }}
          >
            <ModalDialogBox>
              <div
                className="modal-content border-0"
                style={{
                  border: '1px solid rgba(163,230,53,0.25)',
                  background: 'rgba(255,255,255,0.9)',
                  backdropFilter: 'blur(8px) saturate(140%)',
                  borderRadius: '16px',
                  boxShadow: '0 12px 32px rgba(132,204,22,0.25)'
                }}
              >
                <div
                  className="modal-header"
                  style={{
                    background: 'linear-gradient(135deg, rgba(236,252,203,0.95), rgba(217,249,157,0.9))',
                    borderTopLeftRadius: '16px',
                    borderTopRightRadius: '16px',
                    borderBottom: '1px solid rgba(163,230,53,0.35)'
                  }}
                >
                  <h5 className="modal-title fw-bold" style={{ color: '#0b1220' }}>Monthly Report</h5>
                  <button type="button" className="btn-close" onClick={() => setShowReportModal(false)}></button>
                </div>
                <div className="modal-body" style={{ color: '#0b1220' }}>
                  <div className="container-fluid p-2">
                    <div className="row g-3">
                      <div className="col-12 col-sm-6">
                        <label className="form-label fw-bold">Month</label>
                        <select
                          className="form-select"
                          value={reportMonth}
                          onChange={(e) => setReportMonth(Number(e.target.value))}
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>
                              {new Date(0, m - 1).toLocaleString('default', { month: 'long' })}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-12 col-sm-6">
                        <label className="form-label fw-bold">Year</label>
                        <input
                          type="number"
                          className="form-control"
                          value={reportYear}
                          onChange={(e) => setReportYear(Number(e.target.value))}
                          min="2000"
                          max="2100"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  className="modal-footer"
                  style={{
                    background: 'rgba(236,252,203,0.6)',
                    borderTop: '1px solid rgba(163,230,53,0.25)',
                    borderBottomLeftRadius: '16px',
                    borderBottomRightRadius: '16px'
                  }}
                >
                  <ModalActions>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowReportModal(false)}
                      style={{ fontWeight: 600 }}
                    >
                      Close
                    </button>
                    <button
                      className="btn"
                      style={{ backgroundColor: '#22c55e', borderColor: '#16a34a', color: '#ffffff', fontWeight: 700 }}
                      onClick={downloadMonthlyReport}
                      disabled={downloadingReport}
                    >
                      {downloadingReport ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Preparing...
                        </>
                      ) : (
                        'Download Report'
                      )}
                    </button>
                  </ModalActions>
                </div>
              </div>
            </ModalDialogBox>
          </ModalOverlay>
        )}
      </div>
      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmModal.show}
        onClose={() => setConfirmModal({ ...confirmModal, show: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
      />
    </Page >
  );
}

/* --- Small reusable stat card --- */
const StatCard = ({ title, value, bg }) => (
  <div className="bdm-stats-card h-100">
    <div className={`card p-3 bg-${bg} text-white h-100`}>
      <h6 className="mb-2">{title}</h6>
      <h5 className="mb-0">{value}</h5>
    </div>
  </div>
);

/* --- Appointment Form --- */
const AppointmentForm = ({ newEntry, setNewEntry, bdmUsers, currentUser }) => (
  <div className="p-3">
    <div className="row g-3">
      {/* Company Name */}
      <div className="col-12 col-md-6 col-lg-3">
        <label className="form-label fw-bold">Company Name</label>
        <input
          type="text"
          className="form-control"
          placeholder="Enter company name"
          value={newEntry.companyName || ''}
          onChange={(e) => setNewEntry({ ...newEntry, companyName: e.target.value })}
        />
      </div>

      {/* Client Name */}
      <div className="col-12 col-md-6 col-lg-3">
        <label className="form-label fw-bold">Client Name *</label>
        <input
          type="text"
          className="form-control"
          placeholder="Enter client name"
          value={newEntry.client}
          onChange={(e) => setNewEntry({ ...newEntry, client: e.target.value })}
        />
      </div>

      {/* Date and Time */}
      <div className="col-12 col-md-6 col-lg-3">
        <label className="form-label fw-bold">Date & Time *</label>
        <div className="d-flex gap-2">
          <input
            type="date"
            className="form-control"
            value={newEntry.date.split('T')[0] || ''}
            onChange={(e) => {
              const currentDate = new Date(newEntry.date);
              const newDate = new Date(e.target.value);
              // Preserve time if it exists, otherwise set to current time
              currentDate.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
              setNewEntry({ ...newEntry, date: currentDate.toISOString() });
            }}
          />
          <input
            type="time"
            className="form-control"
            value={newEntry.date ? new Date(newEntry.date).toTimeString().slice(0, 5) : ''}
            onChange={(e) => {
              const currentDate = new Date(newEntry.date || new Date());
              const [hours, minutes] = e.target.value.split(':');
              currentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
              setNewEntry({ ...newEntry, date: currentDate.toISOString() });
            }}
          />
        </div>
      </div>

      {/* Renewal Type */}
      <div className="col-12 col-md-6 col-lg-2">
        <label className="form-label fw-bold">Type</label>
        <select
          className="form-select"
          value={newEntry.renewal}
          onChange={(e) => setNewEntry({ ...newEntry, renewal: e.target.value })}
        >
          <option value="fresh">Fresh</option>
          <option value="renewal">Renewal</option>
        </select>
      </div>

      {/* BDM Assignment (Admin/User only) */}
      {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'user') && bdmUsers?.length > 0 && (
        <div className="col-12 col-md-6 col-lg-2">
          <label className="form-label fw-bold">Assign BDM</label>
          <select
            className="form-select"
            value={newEntry.assignedBDM || ''}
            onChange={(e) => setNewEntry({ ...newEntry, assignedBDM: e.target.value })}
          >
            <option value="">Select BDM</option>
            {bdmUsers.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name || user.username}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Met Status */}
      <div className="col-6 col-md-3 col-lg-1">
        <label className="form-label fw-bold">Met</label>
        <div className="form-check form-switch">
          <input
            type="checkbox"
            className="form-check-input"
            checked={newEntry.met}
            onChange={(e) => setNewEntry({ ...newEntry, met: e.target.checked })}
          />
        </div>
      </div>

      {/* Signed Status */}
      <div className="col-6 col-md-3 col-lg-1">
        <label className="form-label fw-bold">Signed</label>
        <div className="form-check form-switch">
          <input
            type="checkbox"
            className="form-check-input"
            checked={newEntry.signed}
            onChange={(e) => setNewEntry({ ...newEntry, signed: e.target.checked })}
          />
        </div>
      </div>

      {/* Contract Value */}
      <div className="col-12 col-md-6 col-lg-3">
        <label className="form-label fw-bold">Contract Value (₹)</label>
        <input
          type="number"
          className="form-control"
          placeholder="Enter contract value"
          value={newEntry.contractValue}
          onChange={(e) => setNewEntry({ ...newEntry, contractValue: e.target.value })}
        />
      </div>

      {/* Pending Status */}
      <div className="col-6 col-md-3 col-lg-1">
        <label className="form-label fw-bold">Pending</label>
        <div className="form-check form-switch">
          <input
            type="checkbox"
            className="form-check-input"
            checked={newEntry.clearancePending}
            onChange={(e) => setNewEntry({ ...newEntry, clearancePending: e.target.checked })}
          />
        </div>
      </div>

      {/* Pending Amount */}
      <div className="col-6 col-md-3 col-lg-2">
        <label className="form-label fw-bold">Pending Amount (₹)</label>
        <input
          type="number"
          className="form-control"
          placeholder="Enter amount"
          value={newEntry.clearanceAmount}
          onChange={(e) => setNewEntry({ ...newEntry, clearanceAmount: e.target.value })}
        />
      </div>

      {/* Follow Status */}
      <div className="col-12 col-md-6 col-lg-3">
        <label className="form-label fw-bold">Follow Up</label>
        <div className="mb-2">
          <div className="form-check form-switch">
            <input
              type="checkbox"
              className="form-check-input"
              checked={newEntry.follow}
              onChange={(e) => setNewEntry({ ...newEntry, follow: e.target.checked })}
            />
            <label className="form-check-label">Schedule Follow Up</label>
          </div>
        </div>
        {newEntry.follow && (
          <input
            type="date"
            className="form-control"
            value={newEntry.followDate || ''}
            onChange={(e) => setNewEntry({ ...newEntry, followDate: e.target.value })}
          />
        )}
      </div>

      {/* Remark */}
      <div className="col-12 col-md-12 col-lg-6">
        <label className="form-label fw-bold">Remark</label>
        <textarea
          className="form-control"
          placeholder="Enter any additional remarks here..."
          value={newEntry.remark || ''}
          onChange={(e) => setNewEntry({ ...newEntry, remark: e.target.value })}
          rows="3"
        />
      </div>
    </div>
  </div>

);

/* --- Appointment Table --- */
const renderAppointmentRow = (app, currentUser, handleEdit, handleDelete) => (
  <tr key={app._id} className="bdm-table-row">
    <td>{app.companyName}</td>
    <td>{app.client}</td>
    <td style={{ width: '150px' }}>
      <div>
        {new Date(app.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: '2-digit'
        })}
      </div>
      <div className="small text-muted">
        {new Date(app.date).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        })}
      </div>
    </td>
    <td>
      <span className={`badge ${app.renewal === 'renewal' ? 'bg-warning' : 'bg-primary'}`}>
        {app.renewal === 'renewal' ? 'Renewal' : 'Fresh'}
      </span>
    </td>
    <td>{app.met ? '✅' : '❌'}</td>
    <td>{app.signed ? '✅' : '❌'}</td>
    <td style={{ width: '120px' }}>
      {app.follow ? (
        app.followDate ? (
          <div>
            <div>✅</div>
            <div className="small">
              {new Date(app.followDate).toLocaleDateString('en-US', {
                year: '2-digit',
                month: '2-digit',
                day: '2-digit'
              })}
            </div>
          </div>
        ) : (
          '✅'
        )
      ) : (
        '❌'
      )}
    </td>
    <td>
      ₹{app.contractValue}
      {app.clearancePending && app.clearanceAmount > 0 && (
        <div className="small text-muted">
          (Net: ₹{Number(app.contractValue) - Number(app.clearanceAmount)})
        </div>
      )}
    </td>
    <td>
      {app.clearancePending ? (
        <div className="text-center">
          <div>⏳</div>
          {app.clearanceAmount > 0 && (
            <div className="small fw-bold text-warning">₹{app.clearanceAmount}</div>
          )}
        </div>
      ) : (
        <div className="text-center">✔️</div>
      )}
    </td>
    <td style={{ width: '200px' }}>
      {app.remark && (
        <div
          className="text-truncate"
          title={app.remark}
          style={{
            maxHeight: '80px',
            overflowY: 'auto',
            whiteSpace: 'normal',
            wordBreak: 'break-word'
          }}
        >
          {app.remark}
        </div>
      )}
    </td>
    {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'bdm') && (
      <td>
        {(app.createdBy?._id?.toString() === currentUser?.id?.toString() || app.createdBy?.toString?.() === currentUser?.id?.toString()) ? (
          <div className="text-primary">
            <strong>📝 By you</strong>
          </div>
        ) : (
          <div>
            Created: {app.createdBy?.deleted ? '[deleted user]' : (app.createdBy?.username || 'Unknown')}
          </div>
        )}
        {(app.assignedBDM?._id?.toString() === currentUser?.id?.toString() || app.assignedBDM?.toString?.() === currentUser?.id?.toString()) ? (
          <div className="text-success">
            <strong>✨Assign to you</strong>
          </div>
        ) : app.assignedBDM?.username && (
          <div>Assigned: {app.assignedBDM.username}</div>
        )}
      </td>
    )}
    <td>
      <div className="d-flex gap-2">
        <button className="btn btn-sm btn-warning" onClick={() => handleEdit(app)}>
          Edit
        </button>
        {currentUser?.userGroup === 'admin' && (
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(app._id)}
          >
            Delete
          </button>
        )}
      </div>
    </td>
  </tr>
);

const AppointmentTable = ({ appointments, handleEdit, handleDelete, currentUser, currentPage, appointmentsPerPage, setCurrentPage }) => {
  // Group appointments for BDM users
  const groupedAppointments = currentUser?.userGroup === 'bdm' ? {
    created: appointments.filter(a => (a.createdBy?._id?.toString() === currentUser?.id?.toString()) || (a.createdBy?.toString?.() === currentUser?.id?.toString())),
    assigned: appointments.filter(a => (a.assignedBDM?._id?.toString() === currentUser?.id?.toString()) || (a.assignedBDM?.toString?.() === currentUser?.id?.toString()))
  } : { all: appointments };

  // Pagination logic
  const indexOfLastAppointment = currentPage * appointmentsPerPage;
  const indexOfFirstAppointment = indexOfLastAppointment - appointmentsPerPage;

  // For BDM users, we need to paginate both created and assigned appointments
  if (currentUser?.userGroup === 'bdm') {
    const createdAppointments = groupedAppointments.created;
    const assignedAppointments = groupedAppointments.assigned;

    // Slice the appointments for current page
    const currentCreatedAppointments = createdAppointments.slice(indexOfFirstAppointment, indexOfLastAppointment);
    const currentAssignedAppointments = assignedAppointments.slice(indexOfFirstAppointment, indexOfLastAppointment);

    return (
      <div>
        <div className="bdm-table-container">
          <div className="table-responsive">
            <StyledTable>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Client Name</th>
                  <th style={{ width: '150px', minWidth: '120px' }}>Date & Time</th>
                  <th>Type</th>
                  <th>Met</th>
                  <th>Signed</th>
                  <th style={{ width: '120px', minWidth: '100px' }}>Follow</th>
                  <th>Value</th>
                  <th>Pending</th>
                  <th style={{ width: '200px', minWidth: '150px' }}>Remark</th>
                  {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'bdm') && <th>Created By / Assigned BDM</th>}
                  <th style={{ width: '120px', minWidth: '100px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {/* Created Appointments Section */}
                <tr key="created-header" style={{ background: 'rgba(163,230,53,0.08)' }}>
                  <td colSpan="12" className="fw-bold" style={{ color: '#14532d' }}>
                    📝 Appointments Created by You ({createdAppointments.length})
                  </td>
                </tr>
                {currentCreatedAppointments.map(app => (
                  <React.Fragment key={`created-${app._id}`}>
                    {renderAppointmentRow(app, currentUser, handleEdit, handleDelete)}
                  </React.Fragment>
                ))}

                {/* Assigned Appointments Section */}
                <tr key="assigned-header" style={{ background: 'rgba(163,230,53,0.08)' }}>
                  <td colSpan="12" className="fw-bold" style={{ color: '#14532d' }}>
                    ✨ Appointments Assigned to You ({assignedAppointments.length})
                  </td>
                </tr>
                {currentAssignedAppointments.map(app => (
                  <React.Fragment key={`assigned-${app._id}`}>
                    {renderAppointmentRow(app, currentUser, handleEdit, handleDelete)}
                  </React.Fragment>
                ))}

                {createdAppointments.length === 0 && assignedAppointments.length === 0 && (
                  <tr>
                    <td colSpan="12" className="text-center">
                      No appointments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </StyledTable>
          </div>

          {/* Pagination for BDM users */}
          <div className="bdm-pagination p-3 mt-4">
            <Pagination
              currentPage={currentPage}
              totalItems={Math.max(createdAppointments.length, assignedAppointments.length)}
              itemsPerPage={appointmentsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>
    );
  } else {
    // For non-BDM users (admin, etc.), paginate all appointments
    const currentAppointments = groupedAppointments.all.slice(indexOfFirstAppointment, indexOfLastAppointment);

    return (
      <div>
        <div className="bdm-table-container">
          <div className="table-responsive">
            <StyledTable>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Client Name</th>
                  <th style={{ width: '150px', minWidth: '120px' }}>Date & Time</th>
                  <th>Type</th>
                  <th>Met</th>
                  <th>Signed</th>
                  <th style={{ width: '120px', minWidth: '100px' }}>Follow</th>
                  <th>Value</th>
                  <th>Pending</th>
                  <th style={{ width: '200px', minWidth: '150px' }}>Remark</th>
                  {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'bdm') && <th>Created By / Assigned BDM</th>}
                  <th style={{ width: '120px', minWidth: '100px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentAppointments.length > 0 ? (
                  currentAppointments.map(app => renderAppointmentRow(app, currentUser, handleEdit, handleDelete))
                ) : (
                  <tr>
                    <td colSpan="12" className="text-center">
                      No appointments found.
                    </td>
                  </tr>
                )}
              </tbody>
            </StyledTable>
          </div>

          {/* Pagination for non-BDM users */}
          <div className="bdm-pagination p-3 mt-4">
            <Pagination
              currentPage={currentPage}
              totalItems={groupedAppointments.all.length}
              itemsPerPage={appointmentsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>
    );
  }
};

const CheckboxField = ({ label, value, onChange }) => (
  <div className="col-md-1 d-flex align-items-center">
    <input
      type="checkbox"
      className="form-check-input me-1"
      checked={value}
      onChange={(e) => onChange(e.target.checked)}
    />
    <label className="mb-0">{label}</label>
  </div>
);

// Pagination Component
const Pagination = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  return (
    <nav className="d-flex justify-content-center mt-3">
      <ul className="pagination">
        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
          <button
            className="page-link"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>
        </li>

        {getPageNumbers().map((page, index) => (
          <li
            key={index}
            className={`page-item ${page === currentPage ? 'active' : ''} ${page === '...' ? 'disabled' : ''}`}
          >
            {page === '...' ? (
              <span className="page-link">...</span>
            ) : (
              <button
                className="page-link"
                onClick={() => onPageChange(page)}
              >
                {page}
              </button>
            )}
          </li>
        ))}

        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
          <button
            className="page-link"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default BDM;
