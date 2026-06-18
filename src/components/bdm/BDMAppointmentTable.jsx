import React, { useState } from 'react';
import styled from 'styled-components';
import { Badge, Form } from 'react-bootstrap';
import BDMPagination from './BDMPagination';
import useBulkSelection from '../../hooks/useBulkSelection';
import BulkActionBar from '../common/BulkActionBar';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const TableContainer = styled.div`
  overflow-x: auto;
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;

  thead {
    background: linear-gradient(135deg, #f0fdf4, #dcfce7);
    position: sticky;
    top: 0;
    z-index: 10;
  }

  th {
    padding: 12px 8px;
    text-align: left;
    font-weight: 700;
    color: #14532d;
    border-bottom: 2px solid #84cc16;
    white-space: nowrap;
  }

  td {
    padding: 10px 8px;
    border-bottom: 1px solid #e5e7eb;
    vertical-align: middle;
  }

  tbody tr {
    transition: background 0.2s ease;

    &:hover {
      background: rgba(163,230,53,0.05);
    }
  }
`;

const ActionButton = styled.button`
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-right: 6px;

  &.edit {
    background: #3b82f6;
    color: white;

    &:hover {
      background: #2563eb;
    }
  }

  &.delete {
    background: #ef4444;
    color: white;

    &:hover {
      background: #dc2626;
    }
  }
`;

const StatusBadge = styled(Badge)`
  font-size: 0.75rem;
  padding: 4px 8px;
  font-weight: 600;
`;

/**
 * BDMAppointmentTable - Displays appointments in a table with pagination
 * @param {Object} props
 * @param {Array} props.appointments - Array of appointment objects
 * @param {Object} props.currentUser - Currently logged in user
 * @param {Function} props.onEdit - Callback when edit button is clicked
 * @param {Function} props.onDelete - Callback when delete button is clicked
 * @param {number} props.currentPage - Current page number
 * @param {number} props.itemsPerPage - Items per page
 * @param {Function} props.onPageChange - Callback when page changes
 * @param {Function} props.formatINR - Function to format currency
 */
onPageChange,
    formatINR,
    onRefresh
}) {
    const {
        selectedIds,
        toggleSelect,
        selectAll,
        clearSelection,
        isSelected,
        isAllSelected,
        isIndeterminate
    } = useBulkSelection(appointments);

    // Paginate appointments
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedAppointments = appointments.slice(startIndex, endIndex);

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatDateTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const canEdit = (appointment) => {
        if (currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') {
            return true;
        }
        return appointment.createdBy?._id === currentUser?.id ||
            appointment.assignedBDM?._id === currentUser?.id;
    };

    return (
        <>
            <TableContainer>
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
                            <th>Date & Time</th>
                            <th>Company</th>
                            <th>Client</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th>Contract Value</th>
                            <th>Pending Amount</th>
                            <th>BDM</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedAppointments.length === 0 ? (
                            <tr>
                                <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                                    No appointments found
                                </td>
                            </tr>
                        ) : (
                            paginatedAppointments.map((appointment) => (
                                <tr key={appointment._id}>
                                    <td>
                                        <Form.Check
                                            type="checkbox"
                                            checked={isSelected(appointment._id)}
                                            onChange={() => toggleSelect(appointment._id)}
                                        />
                                    </td>
                                    <td style={{ minWidth: '140px' }}>
                                        {formatDateTime(appointment.date)}
                                    </td>
                                    <td style={{ minWidth: '150px' }}>
                                        {appointment.companyName || '-'}
                                    </td>
                                    <td style={{ minWidth: '120px' }}>
                                        {appointment.client || '-'}
                                    </td>
                                    <td>
                                        <StatusBadge bg={appointment.renewal === 'renewal' ? 'warning' : 'info'}>
                                            {appointment.renewal === 'renewal' ? 'Renewal' : 'Fresh'}
                                        </StatusBadge>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                            {appointment.met && (
                                                <StatusBadge bg="success">Met</StatusBadge>
                                            )}
                                            {appointment.signed && (
                                                <StatusBadge bg="primary">Signed</StatusBadge>
                                            )}
                                            {appointment.clearancePending && (
                                                <StatusBadge bg="danger">Pending</StatusBadge>
                                            )}
                                            {appointment.follow && (
                                                <StatusBadge bg="warning" text="dark">Follow-up</StatusBadge>
                                            )}
                                            {!appointment.met && !appointment.signed && !appointment.clearancePending && !appointment.follow && (
                                                <StatusBadge bg="secondary">New</StatusBadge>
                                            )}
                                        </div>
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: '600' }}>
                                        {appointment.contractValue ? formatINR(appointment.contractValue) : '-'}
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: '600', color: appointment.clearancePending ? '#ef4444' : '#64748b' }}>
                                        {appointment.clearancePending && appointment.clearanceAmount
                                            ? formatINR(appointment.clearanceAmount)
                                            : '-'}
                                    </td>
                                    <td style={{ minWidth: '100px' }}>
                                        {appointment.assignedBDM?.username || appointment.createdBy?.username || '-'}
                                    </td>
                                    <td style={{ minWidth: '140px' }}>
                                        {canEdit(appointment) && (
                                            <>
                                                <ActionButton className="edit" onClick={() => onEdit(appointment)}>
                                                    <i className="fas fa-edit"></i> Edit
                                                </ActionButton>
                                                <ActionButton className="delete" onClick={() => onDelete(appointment._id)}>
                                                    <i className="fas fa-trash"></i> Delete
                                                </ActionButton>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </StyledTable>
            </TableContainer>

            {/* Pagination */}
            <BDMPagination
                currentPage={currentPage}
                totalItems={appointments.length}
                itemsPerPage={itemsPerPage}
                onPageChange={onPageChange}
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
                                    if (onRefresh) onRefresh();
                                } catch (err) {
                                    toast.error('Failed to delete appointments');
                                }
                            }
                        }
                    }
                ]}
            />
        </>
    );
}

export default BDMAppointmentTable;
