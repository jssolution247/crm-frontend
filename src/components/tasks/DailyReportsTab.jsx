import React from 'react';
import { Button } from 'react-bootstrap';
import { format } from 'date-fns';
import { Pencil, Trash2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { deleteReport } from '../../store/reportsSlice';

const DailyReportsTab = ({ reports, currentUser, canManageTasks, openEditReportModal, onDeleteReport }) => {
    const dispatch = useDispatch();
    const [selectedDate, setSelectedDate] = React.useState(new Date().toISOString().split('T')[0]);

    const handleDeleteReport = (id) => {
        onDeleteReport(id);
    };

    // Filter reports based on selected date
    // Note: r.date is ISO string, so we split by 'T' to compare YYYY-MM-DD
    const filteredReports = reports.filter(r => {
        if (!r.date) return false;
        // Handle both ISO string and potential other formats if necessary, but backend sends ISO
        return r.date.startsWith(selectedDate);
    });

    return (
        <div>
            {/* Filter Controls */}
            <div className="d-flex align-items-center gap-3 mb-3 p-2 bg-light rounded border">
                <div className="fw-semibold text-secondary">Filter by Date:</div>
                <input
                    type="date"
                    className="form-control"
                    style={{ maxWidth: '200px' }}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                />
                <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                >
                    Today
                </Button>
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                    <thead className="bg-light text-secondary">
                        <tr><th className="ps-3">Date</th><th>Staff</th><th>Details</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                        {filteredReports.length === 0 ? (
                            <tr><td colSpan="4" className="text-center py-4 text-muted">
                                {reports.length === 0 ? "No reports found." : `No reports found for ${selectedDate}.`}
                            </td></tr>
                        ) : (
                            filteredReports.map((r, i) => (
                                <tr key={r._id || i}>
                                    <td className="ps-3 fw-bold text-muted">{r.date ? format(new Date(r.date), 'MMM dd') : '-'}</td>
                                    <td>
                                        <div className="fw-bold">{r.userName}</div>
                                    </td>
                                    <td>
                                        {r.items && r.items.length > 0 ? (
                                            <div className="d-flex flex-column gap-1">
                                                {r.items.map((item, idx) => (
                                                    <div key={idx} className="small bg-light p-1 rounded border">
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="badge bg-secondary opacity-75">{item.project}</span>
                                                            <span className={`badge ${item.status === 'Completed' ? 'bg-success' : 'bg-warning'} text-dark`}>{item.status}</span>
                                                        </div>
                                                        <div className="fw-bold">{item.task}</div>
                                                        <div className="text-muted">{item.description}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (<div className="text-muted small">{r.taskDescription || 'No details'}</div>)}
                                    </td>
                                    <td>
                                        {(currentUser?._id === r.user || canManageTasks) && (
                                            <div className="d-flex gap-2">
                                                <Button variant="link" className="p-0 text-primary" onClick={() => openEditReportModal(r)}><Pencil size={16} /></Button>
                                                <Button variant="link" className="p-0 text-danger" onClick={() => handleDeleteReport(r._id)}><Trash2 size={16} /></Button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DailyReportsTab;
