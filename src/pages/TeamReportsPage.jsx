import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchReports, deleteReport, updateReport, clearReportStatus } from '../store/reportsSlice';
import toast from 'react-hot-toast';
import styled from 'styled-components';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { ROLES } from '../constants/roles';
import EditReportModal from '../components/EditReportModal';
import ConfirmationModal from '../components/common/ConfirmationModal';

const Page = styled.div`
  min-height: 100vh;
  padding: 20px;
  background-color: #f8fafc;
`;

const HeaderBar = styled.header`
  margin-bottom: 24px;
  background: white;
  border-radius: 16px;
  padding: 20px 30px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: 1px solid #e2e8f0;
`;

const Title = styled.h1`
  font-size: 1.5rem;
  margin: 0;
  font-weight: 700;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 10px;

  &::before {
    content: '';
    display: block;
    width: 6px;
    height: 24px;
    background: linear-gradient(to bottom, #84cc16, #22c55e);
    border-radius: 3px;
  }
`;

const GlassPanel = styled.div`
  background: white;
  border-radius: 16px;
  padding: 0;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  border: 1px solid #e2e8f0;
  overflow: hidden;
`;

const ActionButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  transition: background-color 0.2s;
  color: #64748b;

  &:hover {
    background-color: #f1f5f9;
    color: #0f172a;
  }

  &.text-danger:hover {
    color: #ef4444;
    background-color: #fef2f2;
  }
`;

const TeamReportsPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { reports, loading, error, successMessage } = useSelector(state => state.reports);
    const { currentUser } = useSelector(state => state.users);
    const [currentPage, setCurrentPage] = React.useState(1);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [reportToEdit, setReportToEdit] = useState(null);
    const itemsPerPage = 10;

    // Confirmation Modal State
    const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: () => { } });

    useEffect(() => {
        if (successMessage) {
            toast.success(successMessage);
            dispatch(clearReportStatus());
        }
        if (error) {
            toast.error(error);
            dispatch(clearReportStatus());
        }
    }, [successMessage, error, dispatch]);

    useEffect(() => {
        dispatch(fetchReports());
    }, [dispatch]);

    // Pagination Logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = reports.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(reports.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    const canEdit = currentUser && (currentUser.userGroup === ROLES.ADMIN || currentUser.userGroup === ROLES.TEAM_LEADER);

    const handleEditClick = (report) => {
        setReportToEdit(report);
        setIsEditModalOpen(true);
    };

    const handleDeleteClick = (reportId) => {
        setConfirmModal({
            show: true,
            title: 'Delete Report',
            message: 'Are you sure you want to delete this report? This action cannot be undone.',
            onConfirm: () => deleteReportAction(reportId)
        });
    };

    const deleteReportAction = async (reportId) => {
        setConfirmModal(prev => ({ ...prev, show: false }));
        await dispatch(deleteReport(reportId));
    };

    const handleSaveReport = async (updatedReport) => {
        await dispatch(updateReport({ id: updatedReport._id, data: updatedReport }));
        setIsEditModalOpen(false);
        setReportToEdit(null);
    };

    const handleDownloadExcel = async () => {
        if (!reports || reports.length === 0) return;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Team Reports');

        // Define Columns
        worksheet.columns = [
            { header: 'Date', key: 'date', width: 15 },
            { header: 'Staff Name', key: 'userName', width: 20 },
            { header: 'Project / Client', key: 'projects', width: 40 },
            { header: 'Task Details', key: 'taskDescription', width: 50 },
            { header: 'Status', key: 'status', width: 15 }
        ];

        // Styling for Header Row
        const headerRow = worksheet.getRow(1);
        headerRow.eachCell((cell) => {
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF92D050' } // Light Green color like in screenshot
            };
            cell.font = { bold: true };
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
        });

        // Add Data
        reports.forEach(r => {
            const row = worksheet.addRow({
                date: r.date ? format(new Date(r.date), 'yyyy-MM-dd') : '-',
                userName: r.userName || '-',
                projects: r.items && r.items.length > 0
                    ? r.items.map(i => i.client ? `${i.project} (${i.client})` : i.project).join(', ')
                    : (r.projects || ''),
                taskDescription: r.items && r.items.length > 0
                    ? r.items.map(i => `[${i.task}]: ${i.description}`).join('\n')
                    : (r.taskDescription || ''),
                status: r.items && r.items.length > 0
                    ? [...new Set(r.items.map(i => i.status))].join(', ')
                    : (r.status || 'Unknown')
            });

            // Styling for Data Rows (add borders and alignment)
            row.eachCell((cell) => {
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
                cell.alignment = { vertical: 'top', wrapText: true };
            });
        });

        // Generate Buffer
        const buffer = await workbook.xlsx.writeBuffer();
        const dataBlob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(dataBlob, `Team_Reports_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    };

    return (
        <Page>
            <HeaderBar>
                <div>
                    <Title>Team Status Reports</Title>
                    <p className="mb-0 text-muted mt-1">Daily work logs from all team members</p>
                </div>
                <div className="d-flex gap-2">
                    <button
                        className="btn btn-success d-flex align-items-center gap-2"
                        onClick={handleDownloadExcel}
                        disabled={loading || reports.length === 0}
                    >
                        <span>Download Excel</span>
                    </button>
                    <button className="btn btn-outline-secondary" onClick={() => navigate('/index')}>
                        &larr; Back to Dashboard
                    </button>
                </div>
            </HeaderBar>

            <GlassPanel>
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light text-secondary">
                            <tr>
                                <th className="ps-4">Date</th>
                                <th>Staff Name</th>
                                <th>Details</th>
                                {canEdit && <th className="text-end pe-4">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={canEdit ? "4" : "3"} className="text-center py-5">Loading reports...</td></tr>
                            ) : reports.length === 0 ? (
                                <tr><td colSpan={canEdit ? "4" : "3"} className="text-center py-5 text-muted">No reports found.</td></tr>
                            ) : (
                                currentItems.map((r, i) => (
                                    <tr key={r._id || i}>
                                        <td className="ps-4 text-muted fw-bold" style={{ width: '120px' }}>
                                            {r.date ? format(new Date(r.date), 'MMM dd') : '-'}
                                        </td>
                                        <td style={{ width: '180px' }}>
                                            <div className="fw-bold text-dark">{r.userName}</div>
                                        </td>
                                        <td>
                                            {r.items && r.items.length > 0 ? (
                                                <div className="d-flex flex-column gap-2">
                                                    {r.items.map((item, idx) => (
                                                        <div key={idx} className="p-1 mb-1 bg-light rounded border border-light">
                                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                                <div className="d-flex align-items-center gap-1 flex-wrap">
                                                                    <span className="badge bg-primary bg-opacity-10 text-primary py-1 px-2" style={{ fontSize: '0.75rem' }}>{item.project || '-'}</span>
                                                                    {item.client && <span className="badge bg-secondary bg-opacity-10 text-secondary py-1 px-2" style={{ fontSize: '0.75rem' }}>{item.client}</span>}
                                                                </div>
                                                                <span className={`badge ${item.status === 'Completed' ? 'bg-success' : item.status === 'In Progress' ? 'bg-info text-dark' : 'bg-warning text-dark'} py-1`} style={{ fontSize: '0.75rem' }}>
                                                                    {item.status}
                                                                </span>
                                                            </div>
                                                            <div className="d-flex flex-column px-1">
                                                                <div className="fw-bold text-dark" style={{ fontSize: '0.85rem', lineHeight: '1.2' }}>{item.task || 'No Functionality'}</div>
                                                                <div className="text-muted" style={{ fontSize: '0.8rem', lineHeight: '1.2' }}>{item.description}</div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                // Legacy Fallback
                                                <div className="p-2 bg-light rounded border border-light">
                                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                                        <span className="badge bg-secondary bg-opacity-10 text-secondary py-1 px-2" style={{ fontSize: '0.75rem' }}>Legacy Report</span>
                                                        <span className={`badge ${r.status === 'Completed' ? 'bg-success' : 'bg-warning text-dark'} py-1`} style={{ fontSize: '0.75rem' }}>
                                                            {r.status || 'Unknown'}
                                                        </span>
                                                    </div>
                                                    <ul className="mb-0 ps-3" style={{ listStyleType: 'disc', textAlign: 'left' }}>
                                                        {(r.taskDescription || '').split('\n').map((line, idx) => (
                                                            line.trim() && <li key={idx} className="text-muted" style={{ fontSize: '0.8rem', maxWidth: '500px' }}>{line.replace(/^- /, '')}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </td>
                                        {canEdit && (
                                            <td className="text-end pe-4">
                                                <div className="d-flex justify-content-end gap-2">
                                                    <ActionButton onClick={() => handleEditClick(r)} title="Edit Report">
                                                        <i className="bi bi-pencil"></i> Edit
                                                    </ActionButton>
                                                    <ActionButton className="text-danger" onClick={() => handleDeleteClick(r._id)} title="Delete Report">
                                                        <i className="bi bi-trash"></i> Delete
                                                    </ActionButton>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {reports.length > itemsPerPage && (
                    <div className="d-flex justify-content-between align-items-center p-3 border-top">
                        <div className="text-muted small">
                            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, reports.length)} of {reports.length}
                        </div>
                        <nav>
                            <ul className="pagination pagination-sm mb-0">
                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                    <button className="page-link" onClick={() => paginate(currentPage - 1)}>Previous</button>
                                </li>
                                {[...Array(totalPages)].map((_, i) => (
                                    <li key={i} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                                        <button className="page-link" onClick={() => paginate(i + 1)}>{i + 1}</button>
                                    </li>
                                ))}
                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                    <button className="page-link" onClick={() => paginate(currentPage + 1)}>Next</button>
                                </li>
                            </ul>
                        </nav>
                    </div>
                )}
            </GlassPanel>

            <EditReportModal
                show={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                report={reportToEdit}
                onSave={handleSaveReport}
            />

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

export default TeamReportsPage;
