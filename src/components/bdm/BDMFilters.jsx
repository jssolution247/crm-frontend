import React from 'react';
import styled from 'styled-components';

const FiltersContainer = styled.div`
  padding: 14px;
`;

const FiltersRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  align-items: end;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Label = styled.label`
  font-weight: 700;
  font-size: 0.9rem;
  color: #334155;
`;

const Select = styled.select`
  padding: 10px 12px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 8px;
  font-size: 0.95rem;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132,204,22,0.1);
  }
`;

const Input = styled.input`
  padding: 10px 12px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 8px;
  font-size: 0.95rem;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132,204,22,0.1);
  }
`;

/**
 * BDMFilters - Filter controls for BDM appointments
 * @param {Object} props
 * @param {string} props.statusFilter - Current status filter value
 * @param {Function} props.onStatusFilterChange - Handler for status filter change
 * @param {string} props.userFilter - Current user filter value
 * @param {Function} props.onUserFilterChange - Handler for user filter change
 * @param {string} props.searchTerm - Current search term
 * @param {Function} props.onSearchChange - Handler for search change
 * @param {Array} props.users - List of users for filtering
 * @param {Object} props.currentUser - Currently logged in user
 * @param {Array} props.appointments - All appointments for extracting unique users
 */
function BDMFilters({
    statusFilter,
    onStatusFilterChange,
    userFilter,
    onUserFilterChange,
    searchTerm,
    onSearchChange,
    users,
    currentUser,
    appointments
}) {
    // Extract unique users from appointments
    const uniqueUsers = React.useMemo(() => {
        const userMap = new Map();

        appointments.forEach(appointment => {
            if (appointment.createdBy?._id && appointment.createdBy?.username) {
                userMap.set(appointment.createdBy._id, {
                    id: appointment.createdBy._id,
                    username: appointment.createdBy.username
                });
            }
            if (appointment.assignedBDM?._id && appointment.assignedBDM?.username) {
                userMap.set(appointment.assignedBDM._id, {
                    id: appointment.assignedBDM._id,
                    username: appointment.assignedBDM.username
                });
            }
        });

        return Array.from(userMap.values());
    }, [appointments]);

    const isAdmin = currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader';

    return (
        <FiltersContainer>
            <FiltersRow>
                {/* Status Filter */}
                <FormGroup>
                    <Label>Status</Label>
                    <Select value={statusFilter} onChange={(e) => onStatusFilterChange(e.target.value)}>
                        <option value="all">All</option>
                        <option value="met">Met</option>
                        <option value="notmet">Not Met</option>
                        <option value="signed">Signed</option>
                        <option value="notsigned">Not Signed</option>
                        <option value="pending">Pending</option>
                        <option value="follow">Followups</option>
                        <option value="renewal">Renewal</option>
                        <option value="fresh">Fresh</option>
                        <option value="duplicates">Repeated Entries</option>
                    </Select>
                </FormGroup>

                {/* User Filter (Admin/Team Leader only) */}
                {isAdmin && (
                    <FormGroup>
                        <Label>User</Label>
                        <Select value={userFilter} onChange={(e) => onUserFilterChange(e.target.value)}>
                            <option value="all">All Users</option>
                            {uniqueUsers.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.username}
                                </option>
                            ))}
                        </Select>
                    </FormGroup>
                )}

                {/* Search Filter */}
                <FormGroup>
                    <Label>Company or Client</Label>
                    <Input
                        type="text"
                        placeholder="Search company or client"
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                </FormGroup>
            </FiltersRow>
        </FiltersContainer>
    );
}

export default BDMFilters;
