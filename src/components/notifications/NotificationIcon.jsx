import React, { useState, useRef, useEffect } from 'react';
import { FaBell } from 'react-icons/fa';
import { Badge } from 'react-bootstrap';
import { useNotifications } from '../../contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { updateTask } from '../../store/tasksSlice';
import toast from 'react-hot-toast';

const NotificationIcon = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotification } = useNotifications();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
  };

  const openTask = (notification) => {
    markAsRead(notification.id);
    setShowDropdown(false);
    const id = notification.taskId;
    navigate(id ? `/tasks?task=${id}` : '/tasks');
  };

  const markTaskComplete = async (notification) => {
    try {
      await dispatch(updateTask({ id: notification.taskId, data: { status: 'completed' } })).unwrap();
      markAsRead(notification.id);
      setShowDropdown(false);
    } catch (e) {
      // Fallback simple error feedback
      toast.error('Failed to mark task complete');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'task_assigned':
        return '📋';
      case 'task_updated':
        return '🔄';
      default:
        return '📢';
    }
  };

  return (
    <div className="position-relative" ref={dropdownRef}>
      <button
        className="btn btn-link text-dark p-2 position-relative"
        onClick={() => setShowDropdown(!showDropdown)}
        style={{ textDecoration: 'none' }}
      >
        <FaBell size={20} />
        {unreadCount > 0 && (
          <Badge
            bg="danger"
            pill
            className="position-absolute"
            style={{
              top: '0px',
              right: '0px',
              fontSize: '0.6rem',
              minWidth: '16px',
              height: '16px'
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </button>

      {showDropdown && (
        <div
          className="position-absolute bg-white border rounded shadow-lg"
          style={{
            right: '0px',
            top: '100%',
            width: '380px',
            maxHeight: '400px',
            zIndex: 1050
          }}
        >
          <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
            <h6 className="mb-0 fw-bold">Notifications</h6>
            {unreadCount > 0 && (
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={markAllAsRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="overflow-auto" style={{ maxHeight: '300px' }}>
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-muted">
                <FaBell size={40} className="mb-2 opacity-50" />
                <p className="mb-0">No notifications yet</p>
              </div>
            ) : (
              <>
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 border-bottom cursor-pointer hover-bg-light ${!notification.read ? 'bg-light' : ''
                      }`}
                    onClick={() => handleNotificationClick(notification)}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8f9fa'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = notification.read ? 'white' : '#f8f9fa'; }}
                  >
                    <div className="d-flex align-items-start">
                      <div className="me-3">
                        <span style={{ fontSize: '1.2rem' }}>
                          {getNotificationIcon(notification.type)}
                        </span>
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start">
                          <h6 className={`mb-1 ${!notification.read ? 'fw-bold' : ''}`}>
                            {notification.title}
                          </h6>
                          <button
                            className="btn btn-sm btn-link text-muted p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              clearNotification(notification.id);
                            }}
                          >
                            ×
                          </button>
                        </div>
                        <p className="mb-1 text-muted small">
                          {notification.message}
                        </p>
                        <small className="text-muted">
                          {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                        </small>
                        {!notification.read && (
                          <div className="d-inline-block bg-primary rounded-circle ms-2"
                            style={{ width: '6px', height: '6px' }}></div>
                        )}
                        {(notification.type === 'task_assigned' || notification.type === 'task_updated') && notification.taskId && (
                          <div className="mt-2 d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={(e) => { e.stopPropagation(); openTask(notification); }}
                            >
                              Open Task
                            </button>
                            <button
                              className="btn btn-sm btn-success"
                              onClick={(e) => { e.stopPropagation(); markTaskComplete(notification); }}
                            >
                              Mark Complete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-2 border-top text-center">
              <button
                className="btn btn-sm btn-link text-muted"
                onClick={() => setShowDropdown(false)}
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationIcon;