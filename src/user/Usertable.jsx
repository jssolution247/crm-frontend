import React, { useState } from "react";
import useUser from "../user/useUser";
import EditUserForm from "./EditUserForm";
import { Modal, Button, Table, Badge, Toast, ToastContainer } from "react-bootstrap";
import api from "../api/axios";

const UserTable = ({ users, onEdit, leadStats = {} }) => {
  const { deleteUser, currentUser } = useUser();
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loadingMap, setLoadingMap] = useState({}); // {userId: boolean}
  const [toast, setToast] = useState({ show: false, message: "", variant: "success" });

  // Filter out deleted users
  const filteredUsers = users.filter(user => !user.deleted);

  const handleEdit = (user) => {
    if (onEdit) {
      onEdit(user);
    } else {
      setSelectedUser(user);
      setShowEditModal(true);
    }
  };

  const handleCheck = async (user, action) => {
    const uid = user._id || user.id;
    if (!uid) {
      setToast({ show: true, message: "Missing user id", variant: "danger" });
      return;
    }
    try {
      setLoadingMap((m) => ({ ...m, [uid]: true }));
      await api.post(`/attendance/${action}`, { userId: uid });
      setToast({ show: true, message: action === 'login' ? 'Checked in successfully' : 'Checked out successfully', variant: "success" });
      window.dispatchEvent(new Event('attendance-updated'));
    } catch (e) {
      setToast({ show: true, message: `Failed to ${action === 'login' ? 'check in' : 'check out'}`, variant: "danger" });
    } finally {
      setLoadingMap((m) => ({ ...m, [uid]: false }));
    }
  };

  const handleDelete = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (selectedUser) {
      try {
        await deleteUser(selectedUser.id);
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Delete failed:", error);
        alert("Failed to delete user.");
      }
    }
  };

  const getRoleVariant = (role) => {
    switch (role) {
      case "admin":
        return "danger";
      case "teamleader":
        return "primary";
      case "bdm":
        return "info";
      case "hr":
        return "success";
      case "telecaller tl":
      case "telecaller-tl":
        return "warning";
      default:
        return "secondary";
    }
  };

  const getStatusDot = (status) => (
    <span style={{
      display: 'inline-block',
      width: 12,
      height: 12,
      borderRadius: '50%',
      marginRight: 6,
      background: status === 'active' ? 'green' : 'red',
      border: '1px solid #ccc',
      verticalAlign: 'middle'
    }}></span>
  );

  return (
    <div className="rounded border p-3">
      {filteredUsers.length > 0 ? (
        <Table responsive bordered hover>
          <thead>
            <tr>
              <th>Username</th>
              <th>Full Name</th>
              <th>Designation</th>
              <th>User Group</th>
              <th>Phone</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>{user.name || '-'}</td>
                <td>{user.designation || '-'}</td>
                <td>
                   <Badge bg={getRoleVariant(user.userGroup)}>{user.userGroup}</Badge>
                </td>
                <td>{user.phone}</td>
                <td>
                  {getStatusDot(user.loginStatus)}
                  <span style={{ verticalAlign: 'middle' }}>{user.loginStatus}</span>
                </td>
                <td className="text-end">
                  <Button
                    variant="success"
                    size="sm"
                    className="me-2"
                    disabled={!!loadingMap[user._id || user.id]}
                    onClick={() => handleCheck(user, 'login')}
                  >
                    <i className="bi bi-box-arrow-in-right" /> Check In
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    className="me-2"
                    disabled={!!loadingMap[user._id || user.id]}
                    onClick={() => handleCheck(user, 'logout')}
                  >
                    <i className="bi bi-box-arrow-right" /> Check Out
                  </Button>
                   <Button
                    variant="outline-primary"
                    size="sm"
                    className="me-2"
                    onClick={() => handleEdit(user)}
                  >
                    <i className="bi bi-pencil" /> Edit
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => handleDelete(user)}
                    disabled={
                      user.id === currentUser?.id || // cannot delete self
                      (currentUser?.userGroup !== "admin" && currentUser?.userGroup !== "hr" && user.userGroup !== "user")
                    }
                  >
                    <i className="bi bi-trash" /> Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <div className="text-center p-4 text-muted">No users found.</div>
      )
      }

      <ToastContainer position="top-end" className="p-3" style={{ zIndex: 1080 }}>
        <Toast bg={toast.variant} onClose={() => setToast((t) => ({ ...t, show: false }))} show={toast.show} delay={2500} autohide>
          <Toast.Body className={toast.variant === 'warning' ? '' : 'text-white'}>{toast.message}</Toast.Body>
        </Toast>
      </ToastContainer>

      {/* Edit Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Edit User</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedUser && (
            <EditUserForm user={selectedUser} onClose={() => setShowEditModal(false)} />
          )}
        </Modal.Body>
      </Modal>

      {/* Delete Modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Delete</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete <strong>{selectedUser?.username}</strong>? This action
          cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
           <Button variant="danger" onClick={confirmDelete}>
            Delete
          </Button>
        </Modal.Footer>
      </Modal>
    </div >
  );
};

export default UserTable;