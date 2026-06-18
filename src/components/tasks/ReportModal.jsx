import React from 'react';
import { Modal, Form, Button } from 'react-bootstrap';

const ReportModal = ({
    show,
    handleClose,
    reportForm,
    setReportForm,
    handleSubmit,
    loading,
    users,
    currentUser
}) => {

    const handleItemChange = (index, field, value) => {
        const newItems = [...reportForm.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setReportForm({ ...reportForm, items: newItems });
    };

    const addItem = () => {
        setReportForm({
            ...reportForm,
            items: [...reportForm.items, { project: '', task: '', description: '', status: 'Completed' }]
        });
    };

    const removeItem = (index) => {
        if (reportForm.items.length > 1) {
            setReportForm({
                ...reportForm,
                items: reportForm.items.filter((_, i) => i !== index)
            });
        }
    };

    return (
        <Modal show={show} onHide={handleClose} centered size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{reportForm._id ? 'Edit Report' : 'Submit Daily Report'}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>Date</Form.Label>
                        <Form.Control
                            type="date"
                            value={reportForm.date}
                            onChange={e => setReportForm({ ...reportForm, date: e.target.value })}
                            required
                        />
                    </Form.Group>

                    {/* Team Leader - Select User */}
                    {currentUser && (
                        ['teamleader', 'team leader'].includes(currentUser.userGroup?.toLowerCase().trim())
                    ) && (
                            <Form.Group className="mb-3">
                                <Form.Label>For User (Optional - Leave blank for yourself)</Form.Label>
                                <Form.Select
                                    value={reportForm.targetUserId || ''}
                                    onChange={e => setReportForm({ ...reportForm, targetUserId: e.target.value })}
                                >
                                    <option value="">Myself ({currentUser.name || currentUser.username})</option>
                                    {users && users.map(u => (
                                        <option key={u._id} value={u._id}>
                                            {u.name || u.username} ({u.username})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        )}

                    <div className="d-flex justify-content-between mb-2">
                        <h6 className="mb-0">Tasks</h6>
                        <Button size="sm" variant="outline-primary" onClick={addItem}>+ Add Task</Button>
                    </div>

                    <div style={{ maxHeight: '50vh', overflowY: 'auto', paddingRight: '5px' }}>
                        {reportForm.items.map((item, idx) => (
                            <div key={idx} className="p-2 border rounded mb-2 position-relative bg-light">
                                {reportForm.items.length > 1 && (
                                    <Button
                                        variant="link"
                                        className="position-absolute top-0 end-0 text-danger p-0 me-2"
                                        onClick={() => removeItem(idx)}
                                    >
                                        &times;
                                    </Button>
                                )}
                                <div className="row g-2">
                                    <div className="col-12">
                                        <Form.Control
                                            size="sm"
                                            placeholder="Project"
                                            value={item.project}
                                            onChange={e => handleItemChange(idx, 'project', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="col-12">
                                        <Form.Control
                                            size="sm"
                                            placeholder="Task Detail"
                                            value={item.task}
                                            onChange={e => handleItemChange(idx, 'task', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="col-12">
                                        <Form.Control
                                            size="sm"
                                            as="textarea"
                                            placeholder="Description"
                                            value={item.description}
                                            onChange={e => handleItemChange(idx, 'description', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="col-6">
                                        <Form.Select
                                            size="sm"
                                            value={item.status}
                                            onChange={e => handleItemChange(idx, 'status', e.target.value)}
                                        >
                                            <option value="Completed">Completed</option>
                                            <option value="In Progress">In Progress</option>
                                            <option value="Pending">Pending</option>
                                        </Form.Select>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="d-flex justify-content-end mt-3 gap-2">
                        <Button variant="secondary" onClick={handleClose}>Cancel</Button>
                        <Button variant="primary" type="submit">
                            {loading ? 'Saving...' : 'Submit Report'}
                        </Button>
                    </div>
                </Form>
            </Modal.Body>
        </Modal>
    );
};

export default ReportModal;
