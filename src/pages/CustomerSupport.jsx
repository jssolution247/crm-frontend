import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { addQuery, assignQuery, fetchQueries, updateQueryStatus, deleteQuery, updateQuery } from "../store/queriesSlice";
import { fetchBdmUsers, fetchTechUsers } from "../store/usersSlice";
import styled from "styled-components";
import { format } from "date-fns";
import toast from 'react-hot-toast';
import ConfirmationModal from '../components/common/ConfirmationModal';

// Styled components
const Page = styled.div`
  min-height: 100vh;
  min-height: 100vh;
  padding: 20px;
  background-color: #ffffff;
`;

const HeaderBar = styled.header`
  margin-bottom: 24px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 20px 30px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
  display: flex;
  justify-content: space-between;
  align-items: center;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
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
  display: flex;
  align-items: center;
  gap: 10px;
`;

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
  margin-bottom: 24px;
`;

const StatusBadge = styled.span`
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  
  ${props => {
    switch (props.status) {
      case 'Resolved': return `
        background-color: #dcfce7;
        color: #15803d;
        border: 1px solid #bbf7d0;
      `;
      case 'In Progress': return `
        background-color: #e0f2fe;
        color: #0369a1;
        border: 1px solid #bae6fd;
      `;
      default: return `
        background-color: #f1f5f9;
        color: #475569;
        border: 1px solid #e2e8f0;
      `;
    }
  }}
`;

const FloatingLabelInput = styled.div`
  position: relative;
  margin-bottom: 0;

  input, select {
    height: 48px;
    padding-top: 10px;
  }
  
  label {
    position: absolute;
    top: -8px;
    left: 10px;
    background: white;
    padding: 0 5px;
    font-size: 0.75rem;
    color: #64748b;
    font-weight: 500;
  }
`;

const CustomerSupport = () => {
  const dispatch = useDispatch();

  // Redux state
  const queries = useSelector((state) => state.queries.queries || []);
  const queriesLoading = useSelector((state) => state.queries.loading);
  const techUsers = useSelector((state) => state.users.techUsers || []);
  const usersLoading = useSelector((state) => state.users.loading);

  // Local state
  const [form, setForm] = useState({
    clientName: "",
    companyName: "",
    phoneNumber: "",
    query: "",
    assignedTo: "",
    status: "Open"
  });
  const [editId, setEditId] = useState(null); // Track editing item
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: () => { } });

  // Initial Data Load
  useEffect(() => {
    const loadData = async () => {
      try {
        await Promise.all([
          dispatch(fetchQueries()),
          dispatch(fetchBdmUsers()),
          dispatch(fetchTechUsers())
        ]);
      } catch (err) {
        setError("Failed to load initial data");
      }
    };
    loadData();
  }, [dispatch]);

  // Handlers
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.clientName || !form.companyName || !form.phoneNumber || !form.query) {
      setError("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      if (editId) {
        // Update existing query
        await dispatch(updateQuery({ id: editId, data: form })).unwrap();
        setEditId(null);
      } else {
        // Create new query
        await dispatch(addQuery(form)).unwrap();
      }

      // Reset form
      setForm({
        clientName: "",
        companyName: "",
        phoneNumber: "",
        query: "",
        assignedTo: "",
        status: "Open"
      });
    } catch (err) {
      setError(err?.message || (editId ? "Failed to update query" : "Failed to add query"));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (q) => {
    setEditId(q._id || q.id);
    setForm({
      clientName: q.clientName,
      companyName: q.companyName,
      phoneNumber: q.phoneNumber,
      query: q.query,
      assignedTo: q.assignedTo || "",
      status: q.status || "Open"
    });
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setForm({
      clientName: "",
      companyName: "",
      phoneNumber: "",
      query: "",
      assignedTo: "",
      status: "Open"
    });
  };

  const handleAssign = (id, assignedTo) => {
    dispatch(assignQuery({ id, assignedTo }));
  };

  const handleStatusChange = (id, status) => {
    dispatch(updateQueryStatus({ id, status }));
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({
      show: true,
      title: 'Delete Query',
      message: 'Are you sure you want to delete this query?',
      onConfirm: () => handleDelete(id)
    });
  };

  const handleDelete = async (id) => {
    setConfirmModal(prev => ({ ...prev, show: false }));
    try {
      await dispatch(deleteQuery(id));
      toast.success("Query deleted successfully");
    } catch (err) {
      toast.error("Failed to delete query");
    }
  };

  // Filtering
  const filteredQueries = queries.filter(q => {
    const matchesSearch =
      q.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.query.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === "All" || q.status === filterStatus || (!q.status && filterStatus === "Open");

    return matchesSearch && matchesStatus;
  });

  const isLoading = loading || queriesLoading || usersLoading;

  return (
    <Page>
      <HeaderBar>
        <div>
          <Title>Customer Support Portal</Title>
          <p className="mb-0 text-muted mt-1">Manage and track client support tickets</p>
        </div>
        <div style={{ display: 'flex', gap: '15px' }}>
          <div className="bg-white p-2 rounded border d-flex gap-3 align-items-center">
            <span className="text-muted small fw-bold text-uppercase">Total: {queries.length}</span>
            <div style={{ width: '1px', height: '15px', background: '#e2e8f0' }}></div>
            <span className="text-warning small fw-bold text-uppercase">Open: {queries.filter(q => !q.status || q.status === 'Open').length}</span>
            <div style={{ width: '1px', height: '15px', background: '#e2e8f0' }}></div>
            <span className="text-success small fw-bold text-uppercase">Solved: {queries.filter(q => q.status === 'Resolved').length}</span>
          </div>
        </div>
      </HeaderBar>

      <GlassPanel>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h5 className="mb-0 text-secondary fw-bold">{editId ? "Edit Support Ticket" : "New Support Ticket"}</h5>
          {editId && (
            <button className="btn btn-sm btn-outline-secondary" onClick={handleCancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
        {error && <div className="alert alert-danger mb-4 rounded-3 shadow-sm">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Client Name *"
                name="clientName"
                value={form.clientName}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Company Name *"
                name="companyName"
                value={form.companyName}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Phone Number *"
                name="phoneNumber"
                value={form.phoneNumber}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                name="assignedTo"
                value={form.assignedTo}
                onChange={handleChange}
              >
                <option value="">-- Assign Tech --</option>
                {techUsers.map(u => (
                  <option key={u._id} value={u.username}>{u.name || u.username}</option>
                ))}
              </select>
            </div>
            <div className="col-md-9">
              <input
                className="form-control"
                placeholder="Query Details *"
                name="query"
                value={form.query}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-3">
              <button
                type="submit"
                className="btn btn-primary w-100 fw-bold"
                disabled={isLoading}
                style={{ background: 'linear-gradient(to right, #84cc16, #65a30d)', border: 'none' }}
              >
                {isLoading ? (editId ? "Updating..." : "Saving...") : (editId ? "Update Ticket" : "+ Create Ticket")}
              </button>
            </div>
          </div>
        </form>
      </GlassPanel>

      {/* Filters */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="d-flex gap-2">
          <button
            className={`btn btn-sm rounded-pill px-3 ${filterStatus === 'All' ? 'btn-dark' : 'btn-light border'}`}
            onClick={() => setFilterStatus('All')}
          >All</button>
          <button
            className={`btn btn-sm rounded-pill px-3 ${filterStatus === 'Open' ? 'btn-warning text-white' : 'btn-light border'}`}
            onClick={() => setFilterStatus('Open')}
          >Open</button>
          <button
            className={`btn btn-sm rounded-pill px-3 ${filterStatus === 'In Progress' ? 'btn-info text-white' : 'btn-light border'}`}
            onClick={() => setFilterStatus('In Progress')}
          >In Progress</button>
          <button
            className={`btn btn-sm rounded-pill px-3 ${filterStatus === 'Resolved' ? 'btn-success' : 'btn-light border'}`}
            onClick={() => setFilterStatus('Resolved')}
          >Resolved</button>
        </div>
        <div style={{ width: '300px' }}>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Search queries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <GlassPanel style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light text-secondary">
              <tr>
                <th className="ps-4">Date</th>
                <th>Last Updated</th>
                <th>Created By</th>
                <th>Client / Company</th>
                <th>Query</th>
                <th>Status</th>
                <th>Est. Days</th>
                <th>Assigned To</th>
                <th>Phone</th>
                <th className="text-end pe-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQueries.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5 text-muted">
                    No queries found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredQueries.map((q) => (
                  <tr key={q._id || q.id}>
                    <td className="ps-4 text-muted" style={{ fontSize: '0.9rem' }}>
                      {q.createdAt ? format(new Date(q.createdAt), 'MMM dd, yyyy') : '-'}
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.9rem' }}>
                      {q.updatedAt ? format(new Date(q.updatedAt), 'MMM dd, HH:mm') : '-'}
                    </td>
                    <td>
                      <div className="fw-bold">{q.createdBy?.name || q.createdBy?.username || 'Unknown'}</div>
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{q.clientName}</div>
                      <div className="small text-muted">{q.companyName}</div>
                    </td>
                    <td>
                      <div className="text-truncate" title={q.query} style={{ maxWidth: '300px' }}>{q.query}</div>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm border-0 bg-transparent fw-bold"
                        value={q.status || 'Open'}
                        onChange={(e) => handleStatusChange(q._id || q.id, e.target.value)}
                        style={{
                          width: 'auto',
                          color: q.status === 'Resolved' ? '#15803d' : q.status === 'In Progress' ? '#0369a1' : '#b45309'
                        }}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {q.daysToComplete || '-'} Days
                      </span>
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={q.assignedTo || ""}
                        onChange={(e) => handleAssign(q._id || q.id, e.target.value)}
                        style={{ width: '150px' }}
                      >
                        <option value="">Unassigned</option>
                        {techUsers.map((u) => (
                          <option key={u._id} value={u.username}>{u.name || u.username}</option>
                        ))}
                      </select>
                    </td>
                    <td className="text-muted small">{q.phoneNumber}</td>
                    <td className="text-end pe-4">
                      <button
                        className="btn btn-link text-primary p-0 opacity-75 hover-opacity-100 me-3"
                        title="Edit Query"
                        onClick={() => handleEdit(q)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                      </button>
                      <button
                        className="btn btn-link text-danger p-0 opacity-50 hover-opacity-100"
                        title="Delete Query"
                        onClick={() => handleDeleteClick(q._id || q.id)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassPanel>

      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmModal.show}
        onClose={() => setConfirmModal({ ...confirmModal, show: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
      />
    </Page>
  );
};

export default CustomerSupport;