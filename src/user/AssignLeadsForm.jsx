import React, { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import api from '../api/axios';

const AssignLeadsForm = ({ users, onLeadsAssigned }) => {
    const [assignedTo, setAssignedTo] = useState('');
    const [rawNumbers, setRawNumbers] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [mode, setMode] = useState('numbers'); // 'numbers' or 'detailed'

    // Only allow assigning to users/telecallers, bdms, or telecaller TLs
    const eligibleUsers = users.filter(u => {
        const role = String(u.userGroup).toLowerCase().trim();
        return role === 'user' || 
               role === 'bdm' || 
               role === 'telecaller' || 
               role.includes('tl') || 
               role.includes('teamleader') || 
               role.includes('admin') || 
               role.includes('hr');
    });

    const handleAssign = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');

        if (!assignedTo) {
            setError('Please select a user to assign leads to.');
            return;
        }

        let payload = { assignedTo };

        if (mode === 'numbers') {
            const phoneNumbers = rawNumbers.match(/\d{5,15}/g);
            if (!phoneNumbers || phoneNumbers.length === 0) {
                setError('No valid phone numbers found.');
                return;
            }
            payload.phoneNumbers = phoneNumbers;
        } else {
            // Parse Excel paste (Tab separated or multiple spaces)
            const lines = rawNumbers.split('\n').filter(l => l.trim() !== '');
            const leads = lines.map(line => {
                // Split by Tab OR 2 or more spaces (in case browser converts tabs)
                const parts = line.split(/\t|\s{2,}/);
                if (parts.length >= 5) {
                    return {
                        companyName: parts[0]?.trim(),
                        clientName: parts[1]?.trim(),
                        designation: parts[2]?.trim(),
                        state: parts[3]?.trim(),
                        MobileNo: parts[4]?.trim()?.replace(/\D/g, ''),
                        industryType: parts[5]?.trim() || ''
                    };
                }
                return null;
            }).filter(l => l !== null && l.MobileNo);

            if (leads.length === 0) {
                setError('No valid lead data found (ensure you copied at least 5 columns from Excel).');
                return;
            }
            payload.leads = leads;
        }

        setIsSubmitting(true);
        try {
            const res = await api.post('/telecaller-leads/upload', payload);
            setMessage(res.data.message || `Successfully assigned leads.`);
            setRawNumbers('');
            if (typeof onLeadsAssigned === 'function') {
                onLeadsAssigned();
            }
        } catch (err) {
            console.error('Failed to assign leads:', err);
            setError(err.response?.data?.error || 'Failed to assign leads.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="p-3">
            <h5 className="mb-4">📋 Bulk Assign Telecaller Leads</h5>
            {message && <Alert variant="success">{message}</Alert>}
            {error && <Alert variant="danger">{error}</Alert>}

            <Form onSubmit={handleAssign}>
                <div className="d-flex gap-2 mb-4">
                    <Button 
                        variant={mode === 'numbers' ? 'primary' : 'outline-primary'} 
                        onClick={() => setMode('numbers')}
                        className="flex-grow-1"
                    >
                        Phone Numbers Only
                    </Button>
                    <Button 
                        variant={mode === 'detailed' ? 'primary' : 'outline-primary'} 
                        onClick={() => setMode('detailed')}
                        className="flex-grow-1"
                    >
                        Excel Paste (Detailed)
                    </Button>
                </div>

                <Form.Group className="mb-4">
                    <Form.Label className="fw-bold">Select Telecaller / BDM / Support Agent</Form.Label>
                    <Form.Select
                        value={assignedTo}
                        onChange={(e) => setAssignedTo(e.target.value)}
                        required
                    >
                        <option value="">-- Select User --</option>
                        {eligibleUsers.map(user => (
                            <option key={user._id || user.id} value={user._id || user.id}>
                                {user.username} - ({user.userGroup})
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>

                <Form.Group className="mb-4">
                    <Form.Label className="fw-bold">
                        {mode === 'numbers' ? 'Paste Phone Numbers' : 'Paste from Excel (Detailed)'}
                    </Form.Label>
                    <Form.Text className="text-muted d-block mb-2">
                        {mode === 'numbers' 
                            ? 'Paste comma-separated numbers, or one per line.' 
                            : 'Copy 6 columns from Excel: Company, Name, Designation, State, Mobile, Industry.'}
                    </Form.Text>
                    <Form.Control
                        as="textarea"
                        rows={8}
                        placeholder={mode === 'numbers' ? "e.g. 9876543210..." : "Company\tName\tDesignation\tState\tMobile\tIndustry..."}
                        value={rawNumbers}
                        onChange={(e) => setRawNumbers(e.target.value)}
                        required
                    />
                    {rawNumbers && (
                        <div className="mt-2 text-primary fw-bold">
                            {mode === 'numbers' 
                                ? `Detected ~${rawNumbers.match(/\d{5,15}/g)?.length || 0} valid numbers`
                                : `Detected ~${rawNumbers.split('\n').filter(l => l.includes('\t')).length} valid rows`
                            }
                        </div>
                    )}
                </Form.Group>

                <Button
                    variant="success"
                    type="submit"
                    disabled={isSubmitting || !assignedTo || !rawNumbers}
                    className="w-100 fw-bold py-2"
                >
                    {isSubmitting ? 'Assigning...' : 'Upload & Assign Leads'}
                </Button>
            </Form>
        </div>
    );
};

export default AssignLeadsForm;
