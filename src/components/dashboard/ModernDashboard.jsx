import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Users, ClipboardList, TrendingUp, IndianRupee, Calendar, CheckCircle, Phone, Mail } from 'lucide-react';
import useUser from '../../user/useUser';
import { fetchDashboardStats } from '../../store/dashboardSlice';
import { fetchTasks } from '../../store/tasksSlice';
import { fetchAppointments } from '../../store/appointmentsSlice';
import Card from 'react-bootstrap/Card';
import Badge from 'react-bootstrap/Badge';

// Modern Stat Card Component
const ModernStatCard = ({ title, value, icon, change, color = "primary" }) => {
  const colorClasses = {
    primary: "bg-blue-500",
    success: "bg-green-500",
    warning: "bg-yellow-500",
    danger: "bg-red-500",
    purple: "bg-purple-500"
  };

  return (
    <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 hover:border-gray-600 transition-all duration-300">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          <h3 className="text-2xl font-bold text-white mt-1">{value}</h3>
        </div>
        <div className={`flex items-center justify-center w-12 h-12 rounded-lg ${colorClasses[color]} text-white`}>
          {icon}
        </div>
      </div>
      
      {change && (
        <div className="flex items-center mt-3">
          <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${change.trend === 'up' ? 'bg-emerald-900/50 text-emerald-400' : 'bg-rose-900/50 text-rose-400'}`}>
            {change.trend === 'up' ? (
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            ) : (
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
            {Math.abs(change.value)}% from last month
          </div>
        </div>
      )}
    </div>
  );
};

// Activity Item Component
const ActivityItem = ({ activity }) => {
  const getActivityIcon = (type) => {
    switch (type) {
      case 'appointment': return <Calendar className="w-4 h-4" />;
      case 'task': return <CheckCircle className="w-4 h-4" />;
      case 'call': return <Phone className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      default: return <Calendar className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'appointment': return 'bg-blue-500';
      case 'task': return 'bg-green-500';
      case 'call': return 'bg-purple-500';
      case 'email': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="flex items-start py-3 border-b border-gray-700 last:border-0">
      <div className={`flex items-center justify-center w-8 h-8 rounded-full ${getActivityColor(activity.type)} text-white mr-3 flex-shrink-0`}>
        {getActivityIcon(activity.type)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">{activity.title}</p>
        <p className="text-gray-400 text-xs mt-1">{activity.description}</p>
      </div>
      <div className="text-gray-500 text-xs whitespace-nowrap ml-2">
        {activity.time}
      </div>
    </div>
  );
};

// Team Member Item Component
const TeamMemberItem = ({ member }) => {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-700 last:border-0">
      <div className="flex items-center">
        <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-medium mr-3">
          {member.initials}
        </div>
        <div>
          <p className="text-white text-sm font-medium">{member.name}</p>
          <p className="text-gray-400 text-xs">{member.role}</p>
        </div>
      </div>
      <div className="flex items-center">
        <div className={`w-2 h-2 rounded-full mr-2 ${member.status === 'active' ? 'bg-green-500' : 'bg-gray-500'}`}></div>
        <span className="text-gray-400 text-xs">{member.status === 'active' ? 'Online' : 'Offline'}</span>
      </div>
    </div>
  );
};

const ModernDashboard = () => {
  const { users, refreshUsers } = useUser();
  const dispatch = useDispatch();
  const [activities, setActivities] = useState([]);
  
  // Get state from Redux store
  const { stats, revenue } = useSelector(state => state.dashboard);
  const { items: tasks } = useSelector(state => state.tasks);
  const { items: appointments } = useSelector(state => state.appointments);

  // Function to determine user status based on last update time
  const getUserStatus = (user) => {
    if (user.userGroup === 'bdm' && user.lastUpdate) {
      const lastUpdate = new Date(user.lastUpdate).getTime();
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;
      return (now - lastUpdate) <= fiveMinutes ? 'active' : 'offline';
    }
    return user.loginStatus || 'offline';
  };

  const activeUsers = users.filter(user => getUserStatus(user) === 'active').length;
  const totalUsers = users.length;

  // --- Initial load ---
  useEffect(() => {
    dispatch(fetchDashboardStats());
    dispatch(fetchTasks());
    dispatch(fetchAppointments());
    refreshUsers && refreshUsers();

    const interval = setInterval(() => {
      dispatch(fetchDashboardStats());
      refreshUsers && refreshUsers();
    }, 30000);

    return () => clearInterval(interval);
  }, [dispatch, refreshUsers]);

  // Process activities
  useEffect(() => {
    // Combine appointments and tasks into activities
    const appointmentActivities = appointments.slice(0, 5).map(appointment => ({
      id: `appointment-${appointment._id}`,
      type: 'appointment',
      title: `Appointment with ${appointment.client}`,
      description: appointment.companyName || `${appointment.renewal === 'renewal' ? 'Renewal' : 'Fresh'} appointment`,
      time: new Date(appointment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: new Date(appointment.createdAt)
    }));

    const taskActivities = tasks.slice(0, 5).map(task => ({
      id: `task-${task._id}`,
      type: 'task',
      title: task.title,
      description: task.description || 'Task created',
      time: new Date(task.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: new Date(task.createdAt)
    }));

    // Combine and sort activities
    const combinedActivities = [...appointmentActivities, ...taskActivities]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 8);

    setActivities(combinedActivities);
  }, [appointments, tasks]);

  // --- Derived values ---
  const contractTrend = stats.currentMonth >= stats.previousMonth ? 'up' : 'down';
  const revenueTrend = revenue.current >= revenue.previous ? 'up' : 'down';
  const taskTrend = tasks.filter(t => t.status === 'pending' && new Date(t.dueDate) < new Date()).length > 0 ? 'down' : 'up';

  // --- Task stats ---
  const taskStats = {
    totalDue: tasks.filter(t => t.status === 'pending').length,
    overdue: tasks.filter(t => t.status === 'pending' && new Date(t.dueDate) < new Date()).length
  };

  // Get recent team members
  const recentTeamMembers = users
    .filter(user => user.userGroup !== 'admin')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map(user => ({
      id: user._id,
      name: user.name || user.username,
      initials: (user.name ? user.name.substring(0, 2) : user.username.substring(0, 2)).toUpperCase(),
      role: user.userGroup === 'teamleader' ? 'Team Leader' : 
            user.userGroup === 'bdm' ? 'BDM' : 
            user.userGroup === 'user' ? 'Telecaller' : user.userGroup,
      status: getUserStatus(user)
    }));

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 mt-2">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <ModernStatCard
          title="Contracts"
          value={stats.currentMonth}
          icon={<TrendingUp size={20} />}
          change={{
            value: Math.abs(stats.currentMonth - stats.previousMonth),
            trend: contractTrend,
          }}
          color="primary"
        />
        <ModernStatCard
          title="Net Sales"
          value={`₹${Number(revenue.current).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={<IndianRupee size={20} />}
          change={{
            value: Math.abs(revenue.current - revenue.previous).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            trend: revenueTrend,
          }}
          color="success"
        />
        <ModernStatCard
          title="Active Users"
          value={activeUsers}
          icon={<Users size={20} />}
          color="purple"
        />
        <ModernStatCard
          title="Tasks Due"
          value={taskStats.totalDue}
          icon={<ClipboardList size={20} />}
          change={{ value: taskStats.overdue, trend: taskTrend }}
          color="warning"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <Card className="bg-gray-800 border-gray-700">
            <Card.Header className="bg-gray-800 border-gray-700 pb-0">
              <div className="flex justify-between items-center">
                <h5 className="text-white font-bold">Recent Activity</h5>
                <Badge bg="secondary">Live</Badge>
              </div>
            </Card.Header>
            <Card.Body className="pt-4">
              {activities.length > 0 ? (
                <div className="space-y-1">
                  {activities.map(activity => (
                    <ActivityItem key={activity.id} activity={activity} />
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No recent activities</p>
              )}
            </Card.Body>
          </Card>
        </div>

        {/* Team Members */}
        <div>
          <Card className="bg-gray-800 border-gray-700 h-full">
            <Card.Header className="bg-gray-800 border-gray-700 pb-0">
              <h5 className="text-white font-bold">Team Members</h5>
            </Card.Header>
            <Card.Body className="pt-4">
              {recentTeamMembers.length > 0 ? (
                <div className="space-y-1">
                  {recentTeamMembers.map(member => (
                    <TeamMemberItem key={member.id} member={member} />
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">No team members found</p>
              )}
            </Card.Body>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ModernDashboard;