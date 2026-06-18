import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { format } from 'date-fns';

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(2px);
`;

const ModalContent = styled.div`
  background: white;
  padding: 24px;
  border-radius: 16px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  position: relative;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 15px;
`;

const ModalTitle = styled.h2`
  margin: 0;
  font-size: 1.5rem;
  color: #1e293b;
  font-weight: 700;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #64748b;
  transition: color 0.2s;

  &:hover {
    color: #ef4444;
  }
`;

const FormGroup = styled.div`
  margin-bottom: 16px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #334155;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  min-height: 80px;
  resize: vertical;
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
`;

const Select = styled.select`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  background-color: white;
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
`;

const ItemContainer = styled.div`
  background-color: #f8fafc;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  margin-bottom: 16px;
  position: relative;
`;

const RemoveButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  background: #fee2e2;
  color: #ef4444;
  border: none;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #fecaca;
    color: #dc2626;
  }
`;

const Button = styled.button`
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;

  ${props => props.variant === 'primary' && `
    background: #3b82f6;
    color: white;
    &:hover { background: #2563eb; }
  `}

  ${props => props.variant === 'secondary' && `
    background: #e2e8f0;
    color: #475569;
    &:hover { background: #cbd5e1; }
  `}

    ${props => props.variant === 'success' && `
    background: #22c55e;
    color: white;
    &:hover { background: #16a34a; }
  `}
`;

const ButtonGroup = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e2e8f0;
`;

const EditReportModal = ({ show, onClose, report, onSave }) => {
    const [formData, setFormData] = useState({
        date: '',
        items: []
    });

    useEffect(() => {
        if (report) {
            setFormData({
                date: report.date ? format(new Date(report.date), 'yyyy-MM-dd') : '',
                items: report.items && report.items.length > 0 ? report.items : []
            });
        }
    }, [report]);

    const handleItemChange = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setFormData({ ...formData, items: newItems });
    };

    const handleAddItem = () => {
        setFormData({
            ...formData,
            items: [
                ...formData.items,
                { project: '', client: '', task: '', description: '', status: 'In Progress' }
            ]
        });
    };

    const handleRemoveItem = (index) => {
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData({ ...formData, items: newItems });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ ...report, ...formData });
    };

    if (!show) return null;

    return (
        <ModalOverlay onClick={onClose}>
            <ModalContent onClick={e => e.stopPropagation()}>
                <ModalHeader>
                    <ModalTitle>Edit Report</ModalTitle>
                    <CloseButton onClick={onClose}>&times;</CloseButton>
                </ModalHeader>

                <form onSubmit={handleSubmit}>
                    <FormGroup>
                        <Label>Date</Label>
                        <Input
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            required
                        />
                    </FormGroup>

                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <Label style={{ marginBottom: 0 }}>Report Items</Label>
                        <Button type="button" variant="success" onClick={handleAddItem} style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
                            + Add Item
                        </Button>
                    </div>

                    {formData.items.length === 0 && (
                        <div className="text-muted text-center py-4 bg-light rounded">
                            No items in this report. Add one to get started.
                        </div>
                    )}

                    {formData.items.map((item, index) => (
                        <ItemContainer key={index}>
                            <RemoveButton type="button" onClick={() => handleRemoveItem(index)}>Remove</RemoveButton>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <Label>Project</Label>
                                    <Input
                                        type="text"
                                        placeholder="Project Name"
                                        value={item.project || ''}
                                        onChange={(e) => handleItemChange(index, 'project', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <Label>Client (Optional)</Label>
                                    <Input
                                        type="text"
                                        placeholder="Client Name"
                                        value={item.client || ''}
                                        onChange={(e) => handleItemChange(index, 'client', e.target.value)}
                                    />
                                </div>
                                <div className="col-12">
                                    <Label>Task Title</Label>
                                    <Input
                                        type="text"
                                        placeholder="Brief task title"
                                        value={item.task || ''}
                                        onChange={(e) => handleItemChange(index, 'task', e.target.value)}
                                    />
                                </div>
                                <div className="col-12">
                                    <Label>Description</Label>
                                    <TextArea
                                        placeholder="Detailed description of work done..."
                                        value={item.description || ''}
                                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-6">
                                    <Label>Status</Label>
                                    <Select
                                        value={item.status || 'In Progress'}
                                        onChange={(e) => handleItemChange(index, 'status', e.target.value)}
                                    >
                                        <option value="In Progress">In Progress</option>
                                        <option value="Completed">Completed</option>
                                        <option value="Pending">Pending</option>
                                        <option value="On Hold">On Hold</option>
                                    </Select>
                                </div>
                            </div>
                        </ItemContainer>
                    ))}

                    <ButtonGroup>
                        <Button type="button" variant="secondary" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="primary">
                            Save Changes
                        </Button>
                    </ButtonGroup>
                </form>
            </ModalContent>
        </ModalOverlay>
    );
};

export default EditReportModal;
