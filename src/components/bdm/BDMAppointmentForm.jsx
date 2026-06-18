import React from 'react';
import styled from 'styled-components';

const FormContainer = styled.div`
  padding: 14px;
`;

const FormRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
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

const TextArea = styled.textarea`
  padding: 10px 12px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 8px;
  font-size: 0.95rem;
  min-height: 80px;
  resize: vertical;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #84cc16;
    box-shadow: 0 0 0 3px rgba(132,204,22,0.1);
  }
`;

const CheckboxGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  user-select: none;

  input[type="checkbox"] {
    width: 18px;
    height: 18px;
    cursor: pointer;
  }
`;

/**
 * BDMAppointmentForm - Form for creating/editing BDM appointments
 * @param {Object} props
 * @param {Object} props.newEntry - Current form data
 * @param {Function} props.setNewEntry - Function to update form data
 * @param {Array} props.bdmUsers - List of BDM users for assignment
 * @param {Object} props.currentUser - Currently logged in user
 * @param {boolean} props.isEditing - Whether form is in edit mode
 */
function BDMAppointmentForm({ newEntry, setNewEntry, bdmUsers, currentUser, isEditing }) {
    const handleChange = (field, value) => {
        setNewEntry({ ...newEntry, [field]: value });
    };

    const handleCheckboxChange = (field) => {
        setNewEntry({ ...newEntry, [field]: !newEntry[field] });
    };

    return (
        <FormContainer>
            <FormRow>
                {/* Company Name */}
                <FormGroup>
                    <Label>Company Name</Label>
                    <Input
                        type="text"
                        placeholder="Enter company name"
                        value={newEntry.companyName || ''}
                        onChange={(e) => handleChange('companyName', e.target.value)}
                    />
                </FormGroup>

                {/* Client Name */}
                <FormGroup>
                    <Label>Client Name *</Label>
                    <Input
                        type="text"
                        placeholder="Enter client name"
                        value={newEntry.client}
                        onChange={(e) => handleChange('client', e.target.value)}
                        required
                    />
                </FormGroup>

                {/* Date & Time */}
                <FormGroup>
                    <Label>Date & Time *</Label>
                    <Input
                        type="datetime-local"
                        value={newEntry.date ? new Date(newEntry.date).toISOString().slice(0, 16) : ''}
                        onChange={(e) => handleChange('date', new Date(e.target.value).toISOString())}
                        required
                    />
                </FormGroup>

                {/* Contract Value */}
                <FormGroup>
                    <Label>Contract Value</Label>
                    <Input
                        type="number"
                        placeholder="Enter amount"
                        value={newEntry.contractValue}
                        onChange={(e) => handleChange('contractValue', e.target.value)}
                        min="0"
                    />
                </FormGroup>
            </FormRow>

            <FormRow>
                {/* Clearance Amount */}
                <FormGroup>
                    <Label>Clearance Amount</Label>
                    <Input
                        type="number"
                        placeholder="Enter pending amount"
                        value={newEntry.clearanceAmount}
                        onChange={(e) => handleChange('clearanceAmount', e.target.value)}
                        min="0"
                        disabled={!newEntry.clearancePending}
                    />
                </FormGroup>

                {/* Follow Date */}
                <FormGroup>
                    <Label>Follow-up Date</Label>
                    <Input
                        type="date"
                        value={newEntry.followDate || ''}
                        onChange={(e) => handleChange('followDate', e.target.value)}
                        disabled={!newEntry.follow}
                    />
                </FormGroup>

                {/* Renewal Type */}
                <FormGroup>
                    <Label>Type</Label>
                    <Select
                        value={newEntry.renewal || 'fresh'}
                        onChange={(e) => handleChange('renewal', e.target.value)}
                    >
                        <option value="fresh">Fresh</option>
                        <option value="renewal">Renewal</option>
                    </Select>
                </FormGroup>

                {/* Assigned BDM */}
                {(currentUser?.userGroup === 'admin' || currentUser?.userGroup === 'teamleader') && (
                    <FormGroup>
                        <Label>Assign to BDM</Label>
                        <Select
                            value={newEntry.assignedBDM || ''}
                            onChange={(e) => handleChange('assignedBDM', e.target.value)}
                        >
                            <option value="">-- Select BDM --</option>
                            {bdmUsers.map((user) => (
                                <option key={user._id} value={user._id}>
                                    {user.username}
                                </option>
                            ))}
                        </Select>
                    </FormGroup>
                )}
            </FormRow>

            {/* Checkboxes */}
            <FormRow>
                <CheckboxGroup>
                    <CheckboxLabel>
                        <input
                            type="checkbox"
                            checked={newEntry.met}
                            onChange={() => handleCheckboxChange('met')}
                        />
                        Met Client
                    </CheckboxLabel>
                </CheckboxGroup>

                <CheckboxGroup>
                    <CheckboxLabel>
                        <input
                            type="checkbox"
                            checked={newEntry.signed}
                            onChange={() => handleCheckboxChange('signed')}
                        />
                        Contract Signed
                    </CheckboxLabel>
                </CheckboxGroup>

                <CheckboxGroup>
                    <CheckboxLabel>
                        <input
                            type="checkbox"
                            checked={newEntry.clearancePending}
                            onChange={() => handleCheckboxChange('clearancePending')}
                        />
                        Clearance Pending
                    </CheckboxLabel>
                </CheckboxGroup>

                <CheckboxGroup>
                    <CheckboxLabel>
                        <input
                            type="checkbox"
                            checked={newEntry.follow}
                            onChange={() => handleCheckboxChange('follow')}
                        />
                        Follow-up Required
                    </CheckboxLabel>
                </CheckboxGroup>
            </FormRow>

            {/* Remark */}
            <FormRow>
                <FormGroup style={{ gridColumn: '1 / -1' }}>
                    <Label>Remark</Label>
                    <TextArea
                        placeholder="Add any additional notes..."
                        value={newEntry.remark || ''}
                        onChange={(e) => handleChange('remark', e.target.value)}
                    />
                </FormGroup>
            </FormRow>
        </FormContainer>
    );
}

export default BDMAppointmentForm;
