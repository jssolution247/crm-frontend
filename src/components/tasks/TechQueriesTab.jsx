import React from 'react';
import { Button } from 'react-bootstrap';
import { format } from 'date-fns';
import { useDispatch } from 'react-redux';
import { updateDaysToComplete, updateQueryStatus, assignQuery } from '../../store/queriesSlice';

const TechQueriesTab = ({ queries, currentUser }) => {
    const dispatch = useDispatch();
    const [filterStatus, setFilterStatus] = React.useState('All');

    const filteredQueries = queries.filter(q => {
        if (filterStatus === 'All') return true;
        if (filterStatus === 'Open') return !q.status || q.status === 'Open'; // Treat undefined as Open
        return q.status === filterStatus;
    });

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="d-flex gap-2">
                    <Button
                        variant={filterStatus === 'All' ? 'dark' : 'light'}
                        size="sm"
                        className="rounded-pill px-3 border"
                        onClick={() => setFilterStatus('All')}
                    >
                        All
                    </Button>
                    <Button
                        variant={filterStatus === 'Open' ? 'warning' : 'light'}
                        size="sm"
                        className={`rounded-pill px-3 border ${filterStatus === 'Open' ? 'text-white' : ''}`}
                        onClick={() => setFilterStatus('Open')}
                    >
                        Open
                    </Button>
                    <Button
                        variant={filterStatus === 'In Progress' ? 'info' : 'light'}
                        size="sm"
                        className={`rounded-pill px-3 border ${filterStatus === 'In Progress' ? 'text-white' : ''}`}
                        onClick={() => setFilterStatus('In Progress')}
                    >
                        In Progress
                    </Button>
                    <Button
                        variant={filterStatus === 'Resolved' ? 'success' : 'light'}
                        size="sm"
                        className="rounded-pill px-3 border"
                        onClick={() => setFilterStatus('Resolved')}
                    >
                        Resolved
                    </Button>
                </div>
            </div>

            <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                    <thead className="bg-light text-secondary">
                        <tr>
                            <th className="ps-3">Date</th>
                            <th>Client / Company</th>
                            <th>Created By</th>
                            <th>Task Details</th>
                            <th>Status</th>
                            <th>Days</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredQueries.length === 0 ? (
                            <tr><td colSpan="7" className="text-center py-4 text-muted">No queries found matching the filter.</td></tr>
                        ) : (
                            filteredQueries.map((q) => (
                                <tr key={q._id || q.id}>
                                    <td className="ps-3 small text-muted">{q.createdAt ? format(new Date(q.createdAt), 'MMM dd') : '-'}</td>
                                    <td><div className="fw-bold">{q.clientName}</div><div className="small text-muted">{q.companyName}</div></td>
                                    <td>
                                        <div className="small fw-bold">{q.createdBy?.name || q.createdBy?.username || 'Unknown'}</div>
                                    </td>
                                    <td><div className="text-truncate" style={{ maxWidth: '300px' }} title={q.query}>{q.query}</div></td>
                                    <td>
                                        <select
                                            className="form-select form-select-sm border-0 fw-bold"
                                            value={q.status || 'Open'}
                                            onChange={(e) => dispatch(updateQueryStatus({ id: q._id || q.id, status: e.target.value }))}
                                            style={{ width: 'auto', background: q.status === 'Resolved' ? '#dcfce7' : q.status === 'In Progress' ? '#e0f2fe' : '#fef9c3' }}
                                        >
                                            <option value="Open">Open</option>
                                            <option value="In Progress">In Progress</option>
                                            <option value="Resolved">Resolved</option>
                                        </select>
                                    </td>
                                    <td>
                                        <input
                                            type="number" className="form-control form-control-sm text-center" style={{ width: '60px' }}
                                            value={q.daysToComplete || ''} placeholder="-"
                                            onChange={e => dispatch(updateDaysToComplete({ id: q._id || q.id, daysToComplete: e.target.value }))}
                                        />
                                    </td>
                                    <td>
                                        {!q.assignedTo ? (
                                            <Button
                                                size="sm"
                                                variant="outline-primary"
                                                onClick={() => dispatch(assignQuery({ id: q._id || q.id, assignedTo: currentUser?.username }))}
                                            >
                                                Pick Up
                                            </Button>
                                        ) : (
                                            <span className="badge bg-light text-secondary border">Assigned</span>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default TechQueriesTab;
