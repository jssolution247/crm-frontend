import React, { useEffect, useState } from 'react';
import { Modal, Form, Button, InputGroup, FormControl } from 'react-bootstrap';
import { format } from 'date-fns';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";

const TaskModal = ({
    show,
    handleClose,
    isEdit = false,
    taskData,
    handleChange,
    handleSubmit,
    users,
    canManageTasks,
    currentUser,
    handleDelete,
    // Note helper props (only for Edit mode)
    notes = [],
    newNote,
    setNewNote,
    handleAddNote,
    noteLoading
}) => {

    // Local state helper for edit data to avoid direct mutation issues if parent doesn't handle it perfect
    // But typically parent handles it.

    return (
        <Modal show={show} onHide={handleClose} centered size={isEdit ? "lg" : "md"}>
            <Modal.Header closeButton>
                <Modal.Title>{isEdit ? taskData?.title : "Add New Task"}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className={isEdit ? "row" : ""}>
                    <div className={isEdit ? "col-md-7 border-end" : "col-12"}>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Title *</Form.Label>
                                <Form.Control name="title" value={taskData?.title || ""} onChange={handleChange} />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control as="textarea" rows={3} name="description" value={taskData?.description || ""} onChange={handleChange} />
                            </Form.Group>

                            <div className="row">
                                <div className="col-6">
                                    <Form.Group className="mb-3">
                                        <Form.Label>Due Date *</Form.Label>
                                        <DatePicker
                                            selected={taskData?.dueDate ? new Date(taskData.dueDate) : null}
                                            onChange={(date) => handleChange({ target: { name: 'dueDate', value: date } })}
                                            showTimeSelect
                                            timeFormat="h:mm aa"
                                            timeIntervals={15}
                                            dateFormat="MM/dd/yyyy h:mm aa"
                                            minDate={new Date()}
                                            maxDate={new Date()}
                                            minTime={new Date().setHours(9, 30, 0, 0)}
                                            maxTime={new Date().setHours(19, 30, 0, 0)}
                                            className="form-control"
                                            placeholderText="Select Date & Time"
                                            required
                                        />
                                    </Form.Group>
                                </div>
                                <div className="col-6">
                                    <Form.Group className="mb-3">
                                        <Form.Label>Priority</Form.Label>
                                        <Form.Select name="priority" value={taskData?.priority || "medium"} onChange={handleChange}>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                            <option value="low">Low</option>
                                        </Form.Select>
                                    </Form.Group>
                                </div>
                            </div>

                            {/* Status (Edit Only) */}
                            {isEdit && (
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select name="status" value={taskData?.status || "pending"} onChange={handleChange}>
                                        <option value="pending">Pending</option>
                                        <option value="completed">Completed</option>
                                    </Form.Select>
                                </Form.Group>
                            )}

                            <Form.Group className="mb-3">
                                <Form.Label>Assignee *</Form.Label>
                                <Form.Select
                                    name="assignee"
                                    value={taskData?.assignee || ""}
                                    onChange={handleChange}
                                    disabled={isEdit && !canManageTasks && taskData?.assignee !== currentUser?._id}
                                >
                                    <option value="">Select...</option>
                                    {users.filter(u => u.userGroup !== "admin").map(u => (
                                        <option key={u._id} value={u._id}>{u.username} ({u.userGroup})</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>

                            {!isEdit && (
                                <div className="d-flex justify-content-end mt-4">
                                    <Button variant="secondary" className="me-2" onClick={handleClose}>Cancel</Button>
                                    <Button variant="primary" onClick={handleSubmit}>Create Task</Button>
                                </div>
                            )}

                            {isEdit && (
                                <div className="d-flex justify-content-between mt-3">
                                    {canManageTasks && (
                                        <Button variant="outline-danger" size="sm" onClick={handleDelete}>Delete Task</Button>
                                    )}
                                    <Button variant="primary" onClick={handleSubmit}>Save Changes</Button>
                                </div>
                            )}
                        </Form>
                    </div>

                    {/* Notes Section (Edit Only) */}
                    {isEdit && (
                        <div className="col-md-5">
                            <h5>Notes</h5>
                            <div className="bg-light p-2 rounded mb-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                {notes && notes.length > 0 ? (
                                    notes.map((n, i) => (
                                        <div key={i} className="bg-white p-2 mb-2 rounded shadow-sm">
                                            <small className="fw-bold">{n.createdBy?.username}</small>
                                            <div className="small">{n.content}</div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-muted small">No notes.</p>
                                )}
                            </div>
                            <InputGroup>
                                <FormControl
                                    placeholder="Add note..."
                                    value={newNote}
                                    onChange={e => setNewNote(e.target.value)}
                                />
                                <Button variant="outline-primary" onClick={handleAddNote} disabled={noteLoading}>Send</Button>
                            </InputGroup>
                        </div>
                    )}
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default TaskModal;
