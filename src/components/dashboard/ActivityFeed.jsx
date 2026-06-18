import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, ListGroup } from 'react-bootstrap';
import {
  FaPhoneAlt,
  FaEnvelope,
  FaCalendarAlt,
  FaCheckCircle,
  FaStickyNote,
  FaClock,
  FaUserCircle
} from 'react-icons/fa';
import useUser from '../../user/useUser';
import { fetchAppointments } from '../../store/appointmentsSlice';
import { fetchTasks } from '../../store/tasksSlice';

const ActivityFeed = () => {
  const [loading, setLoading] = useState(true);
  const { currentUser } = useUser();
  const dispatch = useDispatch();
  
  // Get state from Redux store
  const { items: appointments } = useSelector(state => state.appointments);
  const { items: tasks } = useSelector(state => state.tasks);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Dispatch Redux actions to fetch data
        await Promise.all([
          dispatch(fetchAppointments({ userGroup: currentUser?.userGroup })),
          dispatch(fetchTasks())
        ]);
      } catch (error) {
        console.error('Error fetching activities:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dispatch, currentUser]);

  // Helper function to calculate time ago
  const getTimeAgo = (dateString) => {
    if (!dateString) return 'Unknown time';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now - date;
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInDays < 7) {
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  // Helper function to get initials from name
  const getInitials = (name) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'call':
        return <FaPhoneAlt />;
      case 'email':
        return <FaEnvelope />;
      case 'meeting':
        return <FaCalendarAlt />;
      case 'task':
        return <FaCheckCircle />;
      case 'note':
        return <FaStickyNote />;
      default:
        return <FaClock />;
    }
  };

  const getActivityIconColor = (activity) => {
    if (activity.type === 'meeting') {
      if (activity.signed) return 'text-success';
      if (activity.met) return 'text-primary';
      return 'text-warning';
    } else if (activity.type === 'task') {
      if (activity.completed) return 'text-success';
      return 'text-primary';
    }
    return '';
  };

  // Transform appointments into activity format
  const appointmentActivities = appointments
    .map(appointment => ({
      id: `appointment-${appointment._id}`,
      type: 'meeting',
      title: `Appointment with ${appointment.client}`,
      description: appointment.companyName ? 
        `Company: ${appointment.companyName}` : 
        `Type: ${appointment.renewal === 'renewal' ? 'Renewal' : 'Fresh'}`,
      time: appointment.createdAt,
      timestamp: new Date(appointment.createdAt),
      person: {
        name: appointment.createdBy?.username || 'Unknown User',
        initials: getInitials(appointment.createdBy?.username || 'Unknown User'),
      },
      met: appointment.met,
      signed: appointment.signed
    }));
  
  // Transform tasks into activity format
  const taskActivities = tasks
    .map(task => ({
      id: `task-${task._id}`,
      type: 'task',
      title: task.title,
      description: task.description || 'Task created',
      time: task.createdAt,
      timestamp: new Date(task.createdAt),
      person: {
        name: task.createdBy?.username || 'Unknown User',
        initials: getInitials(task.createdBy?.username || 'Unknown User'),
      },
      completed: task.status === 'completed'
    }));
  
  // Combine and sort all activities by timestamp (newest first)
  const activities = [...appointmentActivities, ...taskActivities]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 10) // Take only the 10 most recent
    .map(activity => ({
      ...activity,
      time: getTimeAgo(activity.time)
    }));

  if (loading) {
    return (
      <Card className="border-0 bg-transparent">
        <Card.Header className="border-0 bg-transparent">
          <h5 className="mb-0" style={{ color: '#14532d', fontWeight: 800 }}>Recent Activity</h5>
        </Card.Header>
        <ListGroup variant="flush">
          <ListGroup.Item className="border-0" style={{ background: 'rgba(255,255,255,0.7)', borderRadius: 12, color: '#475569' }}>
            Loading activities...
          </ListGroup.Item>
        </ListGroup>
      </Card>
    );
  }

  return (
    <Card className="border-0 bg-transparent">
      <Card.Header className="border-0 bg-transparent">
        <h5 className="mb-0" style={{ color: '#14532d', fontWeight: 800 }}>Recent Activity</h5>
      </Card.Header>
      <div style={{ maxHeight: 340, overflowY: 'auto', paddingRight: 4 }}>
        <ListGroup variant="flush">
          {activities.length > 0 ? (
            activities.map((activity) => (
              <ListGroup.Item
                key={activity.id}
                className="border-0 mb-2"
                style={{ background: 'rgba(255,255,255,0.7)', borderRadius: 12, boxShadow: '0 4px 16px rgba(132,204,22,0.12)' }}
              >
                <div className="d-flex align-items-start gap-3">
                  <div
                    className={`d-flex align-items-center justify-content-center rounded-circle ${getActivityIconColor(activity)}`}
                    style={{ width: '36px', height: '36px', background: '#e2f7d3', color: '#166534' }}
                  >
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between">
                      <strong style={{ color: '#0b1220' }}>{activity.title}</strong>
                      <small className="text-muted">{activity.time}</small>
                    </div>
                    <div className="small" style={{ color: '#475569' }}>{activity.description}</div>
                    {activity.person && (
                      <div className="mt-2 d-flex align-items-center gap-2">
                        <div style={{ fontSize: '20px', color: '#16a34a' }}>
                          <FaUserCircle />
                        </div>
                        <span className="small" style={{ color: '#475569' }}>{activity.person.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </ListGroup.Item>
            ))
          ) : (
            <ListGroup.Item className="border-0" style={{ background: 'rgba(255,255,255,0.7)', borderRadius: 12, color: '#475569' }}>
              No recent activities found.
            </ListGroup.Item>
          )}
        </ListGroup>
      </div>
    </Card>
  );
};

export default ActivityFeed;