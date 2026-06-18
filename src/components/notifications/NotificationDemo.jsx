import React from 'react';
import { useNotifications } from '../../contexts/NotificationContext';

const NotificationDemo = () => {
  const { addNotification } = useNotifications();

  const handleTestNotification = () => {
    addNotification({
      id: Date.now(),
      type: 'task_assigned',
      title: 'Test Notification',
      message: 'This is a test notification to verify the system is working',
      timestamp: new Date(),
      read: false,
      taskId: 'test-123',
      assignedBy: 'Admin'
    });
  };

  return (
    <div className="card p-3 mt-3" style={{ maxWidth: '400px' }}>
      <h6>Notification System Test</h6>
      <p className="text-muted small">
        Click the button below to trigger a test notification and see the notification icon update.
      </p>
      <button 
        className="btn btn-sm btn-primary"
        onClick={handleTestNotification}
      >
        🔔 Test Notification
      </button>
    </div>
  );
};

export default NotificationDemo;