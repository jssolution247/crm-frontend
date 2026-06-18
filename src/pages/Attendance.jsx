import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import { saveAs } from "file-saver";
import toast from 'react-hot-toast';
import api from "../api/axios";
import useUser from "../user/useUser";
import { fetchAllUsers } from "../store/usersSlice";
import useBulkSelection from "../hooks/useBulkSelection";
import BulkActionBar from "../components/common/BulkActionBar";
import { Form, Modal } from "react-bootstrap";
import AssignLeadsForm from "../user/AssignLeadsForm";
import AttendanceDashboard from "./AttendanceDashboard";
import StatusLegend from "../components/StatusLegend";
import { TableSkeleton } from "../components/SkeletonLoader";
import { getAttendanceStatus, getLocalYMD } from "../utils/attendanceLogic";

/* -------------------------------------------------------------------------- */
/*                              Helper Functions                              */
/* -------------------------------------------------------------------------- */

// Unified helper to get a string ID/Key for a user or record
const getUKey = (obj) => {
  if (!obj) return "";
  const id = obj._id || obj.userId || obj.id;
  if (id) return String(id);
  return String(obj.username || "").toLowerCase().trim();
};

// (Moved to attendanceLogic.js)

// Format date to YYYY-MM-DD string for API calls
const formatDateToLocalString = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Logic to determine status badge
// (Moved to attendanceLogic.js)

/* -------------------------------------------------------------------------- */
/*                            Main Component                                  */
/* -------------------------------------------------------------------------- */

const Attendance = ({ userId }) => {
  const dispatch = useDispatch();
  const { currentUser, socket, users: globalUsers } = useUser();

  // Data State
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter/View State
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [viewMode, setViewMode] = useState("dashboard"); // 'dashboard' or 'summary'

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("all");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);

  // Manual Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    userId: "",
    date: getLocalYMD(new Date()),
    status: "present",
  });

  // 1. Ensure Users are Loaded
  useEffect(() => {
    if (!globalUsers || globalUsers.length === 0) {
      dispatch(fetchAllUsers());
    }
  }, [dispatch, globalUsers]);

  const allUsers = globalUsers || [];

  // 2. Fetch Attendance Data
  const fetchAttendanceData = useCallback(async () => {
    setLoading(true);
    try {
      const y = selectedYear || (new Date().getFullYear());
      const m = selectedMonth || (new Date().getMonth() + 1);

      // Fetch the ENTIRE selected month's data
      const startOfMonth = new Date(y, m - 1, 1);
      startOfMonth.setHours(0, 0, 0, 0);

      const endOfMonth = new Date(y, m, 0);
      endOfMonth.setHours(23, 59, 59, 999);

      const res = await api.get(`/attendance/range`, {
        params: {
          start: startOfMonth.toISOString(),
          end: endOfMonth.toISOString()
        }
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setAttendanceData(data);
    } catch (err) {
      console.error("Fetch attendance error:", err);
      toast.error("Failed to load attendance data.");
      setAttendanceData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  // Initial Fetch & Update on filters
  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  // 3. Socket Listener for Real-time Updates
  useEffect(() => {
    if (!socket) return;

    const handleUpdate = (data) => {
      console.log("Socket: Attendance updated", data);
      fetchAttendanceData();
    };

    socket.on('attendanceUpdated', handleUpdate);
    return () => socket.off('attendanceUpdated', handleUpdate);
  }, [socket, fetchAttendanceData]);

  // 4. Actions
  const handleManualSubmit = async () => {
    try {
      if (!manualForm.userId || !manualForm.date || !manualForm.status) {
        return toast.error("Please fill all fields");
      }

      const res = await api.post("/attendance/manual", manualForm);
      if (res.data.success) {
        toast.success("Attendance marked successfully");
        setShowManualModal(false);
        fetchAttendanceData(); // Refresh immediately
      } else {
        toast.error(res.data.error || "Failed");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || "Error marking attendance");
    }
  };

  const downloadReport = async () => {
    try {
      const res = await api.get(`/attendance/${selectedYear}/${selectedMonth}/download`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      saveAs(blob, `Attendance_Report_${selectedYear}_${selectedMonth}.xlsx`);
      toast.success("Report downloaded");
    } catch (err) {
      console.error(err);
      toast.error("Download failed");
    }
  };

  // 5. Transform Data for Summary View
  const summaryData = useMemo(() => {
    // Return users grouped with their records
    return allUsers.map(u => {
      const uKey = getUKey(u);
      const userRecords = attendanceData.filter(r => getUKey(r) === uKey);
      const attendanceMap = {};
      userRecords.forEach(r => {
        const ymd = getLocalYMD(r.date, r.dateStr);
        attendanceMap[ymd] = r;
      });
      return { ...u, attendanceMap };
    });
  }, [allUsers, attendanceData]);

  // 6. Filter Summary Data based on search and group
  const filteredSummaryData = useMemo(() => {
    return summaryData.filter(u => {
      const matchesSearch =
        u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.username?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGroup = selectedGroup === "all" || u.userGroup === selectedGroup;
      return matchesSearch && matchesGroup;
    });
  }, [summaryData, searchQuery, selectedGroup]);

  // 7. Extract unique user groups for filter dropdown
  const userGroups = useMemo(() => {
    const groups = new Set(allUsers.map(u => u.userGroup).filter(Boolean));
    return Array.from(groups).sort();
  }, [allUsers]);

  // 8. Paginate filtered data
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredSummaryData.slice(start, start + itemsPerPage);
  }, [filteredSummaryData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredSummaryData.length / itemsPerPage);

  const {
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    isSelected,
    isAllSelected,
    isIndeterminate
  } = useBulkSelection(paginatedData);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedGroup]);


  // Quick update function for SummaryView to use
  const quickUpdateStatus = async (username, date, status) => {
    try {
      const res = await api.post("/attendance/manual", {
        username,
        date: formatDateToLocalString(date),
        status
      });
      if (res.data.success) {
        toast.success("Updated!");
        fetchAttendanceData();
      }
    } catch (err) {
      toast.error("Update failed");
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                                 Render                                     */
  /* -------------------------------------------------------------------------- */

  return (
    <div className="attendance-page container py-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
        <h3 className="fw-bold text-dark">Attendance Management</h3>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={fetchAttendanceData} title="Refresh">
            <i className="fas fa-sync-alt" />
          </button>
          {currentUser?.userGroup === 'admin' && (
            <button className="btn btn-success" onClick={() => setShowManualModal(true)}>
              <i className="fas fa-plus me-2" /> Manual Entry
            </button>
          )}
          {/* Assign Leads feature available to HR and Admins on this page */}
          {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'hr') && (
            <button className="btn btn-warning shadow-sm" style={{ color: '#000', fontWeight: 'bold' }} onClick={() => setShowAssignModal(true)}>
              <i className="fas fa-tasks me-2" /> Assign Leads
            </button>
          )}
          <button className="btn btn-primary shadow-sm" onClick={downloadReport}>
            <i className="fas fa-file-excel me-2" /> Excel Report
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="py-4">
          <TableSkeleton rows={10} cols={35} />
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* 1. Dashboard Section */}
          <AttendanceDashboard
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            socket={socket}
            // Pass pre-fetched data to avoid double API calls
            preFetchedUsers={allUsers}
            preFetchedData={attendanceData}
          />

          {/* 2. Monthly Summary Section */}
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white border-bottom-0 py-3 d-flex align-items-center justify-content-between">
              <h5 className="mb-0 fw-bold">Monthly Summary</h5>
              <div className="d-flex gap-2">
                <select className="form-select" style={{ width: 140 }} value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))}>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                  ))}
                </select>
                <select className="form-select" style={{ width: 100 }} value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
                  {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="card-body">
              {/* Status Legend */}
              <StatusLegend />

              {/* Search and Filter */}
              <div className="d-flex gap-2 mb-3">
                <div className="input-group" style={{ maxWidth: 400 }}>
                  <span className="input-group-text bg-white">
                    <i className="fas fa-search text-muted"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search employees by name or username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      className="btn btn-outline-secondary"
                      onClick={() => setSearchQuery("")}
                      title="Clear search"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                </div>
                <select
                  className="form-select"
                  style={{ maxWidth: 200 }}
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                >
                  <option value="all">All Groups</option>
                  {userGroups.map(group => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              </div>

              {/* Results Count */}
              {(searchQuery || selectedGroup !== "all") && (
                <div className="alert alert-info py-2 mb-3">
                  <i className="fas fa-filter me-2"></i>
                  Showing {filteredSummaryData.length} of {summaryData.length} employees
                </div>
              )}
            </div>
            <div className="card-body p-0">
              <SummaryViewTableFinal
                data={paginatedData}
                year={selectedYear}
                month={selectedMonth}
                onUpdate={quickUpdateStatus}
                onToggleSelect={toggleSelect}
                isSelected={isSelected}
                isAllSelected={isAllSelected}
                isIndeterminate={isIndeterminate}
                selectAll={selectAll}
                selectedIds={selectedIds}
                clearSelection={clearSelection}
                fetchAttendanceData={fetchAttendanceData}
              />
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="card-footer bg-white border-top">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                  <div className="d-flex align-items-center gap-2">
                    <span className="text-muted small">Show:</span>
                    <select
                      className="form-select form-select-sm"
                      style={{ width: 80 }}
                      value={itemsPerPage}
                      onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <span className="text-muted small">
                      Showing {((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, filteredSummaryData.length)} of {filteredSummaryData.length}
                    </span>
                  </div>

                  <nav>
                    <ul className="pagination pagination-sm mb-0">
                      <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(1)}
                          disabled={currentPage === 1}
                        >
                          <i className="fas fa-angle-double-left"></i>
                        </button>
                      </li>
                      <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(p => p - 1)}
                          disabled={currentPage === 1}
                        >
                          <i className="fas fa-angle-left"></i>
                        </button>
                      </li>

                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }

                        return (
                          <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                            <button
                              className="page-link"
                              onClick={() => setCurrentPage(pageNum)}
                            >
                              {pageNum}
                            </button>
                          </li>
                        );
                      })}

                      <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(p => p + 1)}
                          disabled={currentPage === totalPages}
                        >
                          <i className="fas fa-angle-right"></i>
                        </button>
                      </li>
                      <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => setCurrentPage(totalPages)}
                          disabled={currentPage === totalPages}
                        >
                          <i className="fas fa-angle-double-right"></i>
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual Modal */}
      {showManualModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Manual Attendance Entry</h5>
                <button className="btn-close" onClick={() => setShowManualModal(false)} />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Employee</label>
                  <select className="form-select" value={manualForm.userId} onChange={e => setManualForm({ ...manualForm, userId: e.target.value })}>
                    <option value="">Select Employee...</option>
                    {allUsers.map(u => <option key={u._id} value={u._id}>{u.username} ({u.userGroup})</option>)}
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-control" value={manualForm.date} onChange={e => setManualForm({ ...manualForm, date: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={manualForm.status} onChange={e => setManualForm({ ...manualForm, status: e.target.value })}>
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                    <option value="permission">Permission</option>
                    <option value="half-day">Half Day</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowManualModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleManualSubmit}>Save Status</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Leads Modal */}
      <Modal size="lg" show={showAssignModal} onHide={() => setShowAssignModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Assign Telecaller Leads</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <AssignLeadsForm users={allUsers} />
        </Modal.Body>
      </Modal>

    </div>
  );
};


/* -------------------------------------------------------------------------- */
/*                            Summary View Component                          */
/* -------------------------------------------------------------------------- */


const SummaryViewRow = React.memo(({ user, days, onCellClick, onToggleSelect, isSelected }) => {
  let pCount = 0;
  let aCount = 0;

  return (
    <tr key={user._id}>
      <td
        className="bg-light fw-bold text-dark ps-3 border-end"
        style={{
          position: 'sticky',
          left: 0,
          zIndex: 22,
          backgroundColor: '#f8f9fa',
          boxShadow: '2px 0 4px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <Form.Check
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(user._id)}
        />
        <span style={{ whiteSpace: 'nowrap' }}>{user.name || user.username}</span>
      </td>
      {days.map((d) => {
        const ymd = getLocalYMD(d, null);
        const record = user.attendanceMap[ymd];
        const { text, className } = getAttendanceStatus(record, d, user.createdAt);
        const isSun = d.getDay() === 0;

        // Count stats - only count working days (not Sundays, not before joined, not future)
        if (!isSun && text !== "-" && text !== "Sunday") {
          if (["Present", "Leave", "Permission"].includes(text)) pCount++;
          else if (text === "Half Day") {
            pCount += 0.5;
            aCount += 0.5;
          }
          else if (text === "Absent" && d <= new Date()) aCount++;
        }

        // Cell Content
        let badge;
        if (text === "Sunday" || isSun) {
          badge = <span className="text-secondary small fw-bold">S</span>;
        } else if (text === "-") {
          badge = <span className="text-muted">-</span>;
        } else {
          // Display "PR" for Permission, "H/D" for Half Day, otherwise first char (P, A, L)
          const displayChar = text === "Permission" ? "PR" : (text === "Half Day" ? "H/D" : text.charAt(0));
          badge = (
            <span
              className={`badge ${className}`}
              style={{ fontSize: (text === "Permission" || text === "Half Day") ? "0.65rem" : "0.75rem", width: 28, height: 22, display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              {displayChar}
            </span>
          );
        }

        return (
          <td key={ymd} className={`text-center p-1 ${isSun ? "bg-body-tertiary" : ""}`} style={{ verticalAlign: "middle" }}>
            <div
              style={{ cursor: "pointer", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
              onClick={(e) => onCellClick(e, user, d)}
            >
              {badge}
            </div>
          </td>
        );
      })
      }
      <td className="bg-success-subtle text-center fw-bold border-start" style={{ position: "sticky", right: 70, zIndex: 20 }}>
        {Number.isInteger(pCount) ? pCount : Math.floor(pCount) === 0 ? "1/2" : `${Math.floor(pCount)} 1/2`}
      </td>
      <td className="bg-danger-subtle text-center fw-bold text-danger border-start" style={{ position: "sticky", right: 0, zIndex: 20 }}>
        {Number.isInteger(aCount) ? aCount : Math.floor(aCount) === 0 ? "1/2" : `${Math.floor(aCount)} 1/2`}
      </td>
    </tr >
  );
});

// Fixing SummaryViewTable Logic fully before returning string
const SummaryViewTableFinal = ({ data, year, month, onUpdate, onToggleSelect, isSelected, isAllSelected, isIndeterminate, selectAll, selectedIds, clearSelection, fetchAttendanceData }) => {
  const [activeCell, setActiveCell] = useState(null); // { user, date, top, left }

  // Generate days... (same)
  const days = useMemo(() => {
    const list = [];
    const date = new Date(year, month - 1, 1);
    while (date.getMonth() === month - 1) {
      list.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return list;
  }, [year, month]);

  useEffect(() => {
    const closeListener = () => setActiveCell(null);
    window.addEventListener("click", closeListener);
    window.addEventListener("scroll", closeListener, true);
    return () => {
      window.removeEventListener("click", closeListener);
      window.removeEventListener("scroll", closeListener, true);
    };
  }, []);

  const handleCellClick = useCallback((e, user, date) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    // If less than 250px space below, open upwards
    const direction = spaceBelow < 250 ? 'up' : 'down';

    setActiveCell({
      user,
      date,
      rect,
      direction
    });
  }, []);

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body p-0">
        <div className="table-responsive" style={{ maxHeight: "65vh", overflow: "auto" }}>
          <table className="table table-bordered mb-0">
            <thead className="table-dark sticky-top" style={{ zIndex: 20 }}>
              <tr>
                <th
                  className="table-dark ps-3"
                  style={{
                    minWidth: 150,
                    position: 'sticky',
                    left: 0,
                    zIndex: 25,
                    backgroundColor: '#212529',
                    boxShadow: '2px 0 4px rgba(0,0,0,0.1)'
                  }}
                >
                  Employee
                </th>
                {days.map((d) => {
                  const isSun = d.getDay() === 0;
                  return (
                    <th key={d} className={`text-center small ${isSun ? "bg-secondary" : "bg-dark text-white"}`} style={{ minWidth: 50 }}>
                      <div>{d.getDate()}</div>
                      <div className="text-light" style={{ fontSize: "0.7rem" }}>
                        {d.toLocaleDateString("en-US", { weekday: "short" })}
                      </div>
                    </th>
                  );
                })}
                <th
                  className="bg-dark ps-3"
                  style={{
                    width: 40,
                    position: 'sticky',
                    left: 0,
                    zIndex: 30,
                    backgroundColor: '#212529',
                  }}
                >
                  <Form.Check
                    type="checkbox"
                    checked={isAllSelected}
                    ref={input => {
                      if (input) input.indeterminate = isIndeterminate;
                    }}
                    onChange={selectAll}
                    style={{ filter: 'invert(1) hue-rotate(180deg)' }}
                  />
                </th>
                <th className="bg-success text-white text-center shadow-sm" style={{ minWidth: 70, position: "sticky", right: 70, zIndex: 25 }}>
                  P
                </th>
                <th className="bg-danger text-white text-center shadow-sm" style={{ minWidth: 70, position: "sticky", right: 0, zIndex: 25 }}>
                  A
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((user) => (
                <SummaryViewRow
                  key={user._id}
                  user={user}
                  days={days}
                  onCellClick={handleCellClick}
                  onToggleSelect={onToggleSelect}
                  isSelected={isSelected(user._id)}
                />
              ))}
            </tbody>
          </table>
        </div>

        {/* Render Dropdown using Fixed Position */}
        {activeCell && (
          <div
            className="dropdown-menu show shadow-sm"
            style={{
              position: "fixed",
              top: activeCell.direction === 'up' ? activeCell.rect.top : activeCell.rect.bottom,
              left: activeCell.rect.left + activeCell.rect.width / 2,
              transform: activeCell.direction === 'up' ? "translate(-50%, -100%)" : "translateX(-50%)",
              zIndex: 9999,
              minWidth: "160px",
              padding: "0.5rem 0",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dropdown-header py-1 small text-muted text-center border-bottom mb-1">{activeCell.date.toLocaleDateString()}</div>
            <button
              className="dropdown-item small py-2"
              onClick={() => {
                onUpdate(activeCell.user.username, activeCell.date, "present");
                setActiveCell(null);
              }}
            >
              <i className="fas fa-check-circle text-success me-2"></i>Mark Present
            </button>
            <button
              className="dropdown-item small py-2"
              onClick={() => {
                onUpdate(activeCell.user.username, activeCell.date, "absent");
                setActiveCell(null);
              }}
            >
              <i className="fas fa-times-circle text-danger me-2"></i>Mark Absent
            </button>
            <button
              className="dropdown-item small py-2"
              onClick={() => {
                onUpdate(activeCell.user.username, activeCell.date, "leave");
                setActiveCell(null);
              }}
            >
              <i className="fas fa-umbrella-beach text-warning me-2"></i>Mark Leave
            </button>
            <button
              className="dropdown-item small py-2"
              onClick={() => {
                onUpdate(activeCell.user.username, activeCell.date, "permission");
                setActiveCell(null);
              }}
            >
              <i className="fas fa-clock text-primary me-2"></i>Mark Permission
            </button>
            <button
              className="dropdown-item small py-2"
              onClick={() => {
                onUpdate(activeCell.user.username, activeCell.date, "half-day");
                setActiveCell(null);
              }}
            >
              <i className="fas fa-hourglass-half text-info me-2"></i>Mark Half Day
            </button>
          </div>
        )}
      </div>

      <BulkActionBar
        count={selectedIds.length}
        onClear={clearSelection}
        actions={[
          {
            label: 'Mark Present',
            variant: 'success',
            icon: 'fas fa-check-circle',
            onClick: async () => {
              try {
                const date = formatDateToLocalString(new Date(year, month - 1, new Date().getDate()));
                await api.post('/attendance/bulk-manual', { userIds: selectedIds, date, status: 'present' });
                toast.success('Attendance updated');
                clearSelection();
                fetchAttendanceData();
              } catch (err) {
                toast.error('Failed to update attendance');
              }
            }
          },
          {
            label: 'Mark Absent',
            variant: 'danger',
            icon: 'fas fa-times-circle',
            onClick: async () => {
              try {
                const date = formatDateToLocalString(new Date(year, month - 1, new Date().getDate()));
                await api.post('/attendance/bulk-manual', { userIds: selectedIds, date, status: 'absent' });
                toast.success('Attendance updated');
                clearSelection();
                fetchAttendanceData();
              } catch (err) {
                toast.error('Failed to update attendance');
              }
            }
          },
          {
            label: 'Mark Half Day',
            variant: 'info',
            icon: 'fas fa-hourglass-half',
            onClick: async () => {
              try {
                const date = formatDateToLocalString(new Date(year, month - 1, new Date().getDate()));
                await api.post('/attendance/bulk-manual', { userIds: selectedIds, date, status: 'half-day' });
                toast.success('Attendance updated');
                clearSelection();
                fetchAttendanceData();
              } catch (err) {
                toast.error('Failed to update attendance');
              }
            }
          }
        ]}
      />
    </div>
  );
};

export default Attendance;