import React, { useState, useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay } from 'date-fns';
import styled from 'styled-components';
import api from '../api/axios';
import useUser from '../user/useUser';
import AddEventDialog from '../components/AddEventDialog'; // adjust the path as needed

// Styled components matching dashboard design
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #ffffff;
`;

const HeaderBar = styled.header`
  margin-bottom: 16px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
`;

const Title = styled.h1`
  font-size: 1.5rem;
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
`;

const GradientButton = styled.button`
  border: 0;
  color: #14532d;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
  white-space: nowrap;
  &:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(34,197,94,0.35); filter: brightness(1.02); }
  &:active { transform: translateY(0); }
`;

const CalendarPage = () => {
  const { currentUser } = useUser();
  const [date, setDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [reminder, setReminder] = useState("");
  const [activeReminders, setActiveReminders] = useState([]);
  const reminderIntervalRef = useRef();

  // Fetch appointments
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        // Fetch appointments based on user role
        // For now, we'll fetch all relevant appointments for the user
        const res = await api.get('/appointments');
        const appointments = Array.isArray(res.data) ? res.data : [];

        // Map appointments to calendar events
        const mappedEvents = appointments.map(app => ({
          id: app._id,
          title: `${app.client} (${app.companyName || 'No Company'})`,
          date: new Date(app.date),
          time: new Date(app.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: app.met ? 'meeting' : 'task', // Simple mapping
          original: app
        }));

        setEvents(mappedEvents);
      } catch (err) {
        console.error("Error fetching calendar events:", err);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchEvents();
    }
  }, [currentUser]);

  const filteredEvents = date
    ? events.filter(
      (event) =>
        event.date.getDate() === date.getDate() &&
        event.date.getMonth() === date.getMonth() &&
        event.date.getFullYear() === date.getFullYear()
    )
    : [];

  const handleDateChange = (e) => {
    setDate(new Date(e.target.value));
  };

  // Calendar grid logic
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const rows = [];
  let days = [];
  let day = startDate;
  let formattedDate = '';
  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      formattedDate = format(day, 'd');
      const cloneDay = day;
      const dayEvents = events.filter(ev => isSameDay(ev.date, day));
      days.push(
        <td
          key={day}
          className={`text-center align-middle ${!isSameMonth(day, monthStart) ? 'text-muted' : ''} ${isSameDay(day, date) ? 'bg-primary text-white' : ''}`}
          style={{ cursor: 'pointer', height: 80, verticalAlign: 'top', border: '1px solid #dee2e6', position: 'relative' }}
          onClick={() => {
            setDate(cloneDay);
            setSelectedDate(cloneDay);
            setShowAddEvent(true);
          }}
        >
          <div>{formattedDate}</div>
          <div style={{ fontSize: 10, marginTop: 2 }}>
            {dayEvents.length > 0 && (
              <div style={{ textAlign: 'left' }}>
                {dayEvents.map(ev => (
                  <div key={ev.id} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 'bold' }}>
                    <span style={{ fontSize: 11 }}>&#8226; {ev.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </td>
      );
      day = addDays(day, 1);
    }
    rows.push(<tr key={day}>{days}</tr>);
    days = [];
  }

  // Add event handler
  const handleAddEvent = (eventData) => {
    setEvents(prev => [...prev, { ...eventData, id: Date.now(), date: selectedDate }]);
    setShowAddEvent(false);
    setReminder(`Reminder: Event '${eventData.title}' added for ${format(selectedDate, 'MMMM d, yyyy')}`);
    setTimeout(() => setReminder(""), 4000);
  };

  // Real-time reminders: check every 10 seconds
  useEffect(() => {
    if (reminderIntervalRef.current) clearInterval(reminderIntervalRef.current);
    reminderIntervalRef.current = setInterval(() => {
      const now = new Date();
      const reminders = events
        .filter(ev => {
          // Only for today
          const eventDate = new Date(ev.date);
          if (
            eventDate.getFullYear() !== now.getFullYear() ||
            eventDate.getMonth() !== now.getMonth() ||
            eventDate.getDate() !== now.getDate()
          ) return false;
          // Parse event time (hh:mm AM/PM or 24h)
          let [h, m] = [0, 0];
          if (ev.time) {
            const match = ev.time.match(/(\d+):(\d+) ?([APMapm]*)/);
            if (match) {
              h = parseInt(match[1], 10);
              m = parseInt(match[2], 10);
              if (match[3]) {
                const ampm = match[3].toLowerCase();
                if (ampm === 'pm' && h < 12) h += 12;
                if (ampm === 'am' && h === 12) h = 0;
              }
            }
          }
          const eventDateTime = new Date(eventDate);
          eventDateTime.setHours(h, m, 0, 0);
          const diff = eventDateTime - now;
          return diff > 0 && diff <= 2 * 60 * 1000; // within next 2 minutes
        })
        .map(ev => ev.id);
      setActiveReminders(reminders);
    }, 10000);
    return () => clearInterval(reminderIntervalRef.current);
  }, [events]);

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Calendar</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            {date ? format(date, 'MMMM yyyy') : 'Manage your events'}
          </p>
        </div>
        <AddEventDialog />
      </HeaderBar>

      <GlassPanel>
        {/* Calendar Grid */}
        <div className="mb-4">
          <table className="table table-bordered" style={{
            tableLayout: 'fixed',
            width: '100%',
            background: '#fff',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <thead>
              <tr>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Sun</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Mon</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Tue</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Wed</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Thu</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Fri</th>
                <th className="text-center" style={{ backgroundColor: '#f0fdf4', color: '#14532d' }}>Sat</th>
              </tr>
            </thead>
            <tbody>{rows}</tbody>
          </table>
        </div>

        {/* Date Picker and Events Display */}
        <div className="row g-4">
          <div className="col-md-4">
            <GlassPanel>
              <h5 style={{ color: '#14532d', fontWeight: 700, marginBottom: '16px' }}>Select Date</h5>
              <input
                type="date"
                className="form-control"
                value={date.toISOString().split('T')[0]}
                onChange={handleDateChange}
                style={{
                  borderColor: '#a3e635',
                  borderRadius: '999px',
                  padding: '8px 16px'
                }}
              />
            </GlassPanel>
          </div>
          <div className="col-md-8">
            <GlassPanel>
              <h5 style={{ color: '#14532d', fontWeight: 700, marginBottom: '16px' }}>
                {date ? `Events for ${format(date, 'MMMM d, yyyy')}` : 'Select a date to view events'}
              </h5>
              {filteredEvents.length > 0 ? (
                <div className="d-flex flex-column gap-3">
                  {filteredEvents.map((event) => (
                    <div key={event.id} className="d-flex align-items-center p-3 rounded" style={{
                      border: '1px solid rgba(163,230,53,0.25)',
                      background: 'rgba(255, 255, 255, 0.5)'
                    }}>
                      <div
                        className="me-3 rounded"
                        style={{
                          width: '8px',
                          height: '48px',
                          backgroundColor:
                            event.type === 'meeting'
                              ? '#84cc16'
                              : event.type === 'task'
                                ? '#22c55e'
                                : '#a3e635',
                        }}
                      ></div>
                      <div>
                        <h6 className="mb-1" style={{ color: '#14532d', fontWeight: 600 }}>{event.title}</h6>
                        <small style={{ color: '#64748b' }}>{event.time}</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4" style={{ color: '#64748b' }}>
                  No events scheduled for this date
                </div>
              )}
            </GlassPanel>
          </div>
        </div>
      </GlassPanel>

      {/* Add Event Dialog (custom, not the imported one) */}
      {showAddEvent && (
        <div className="modal show" style={{ display: 'block', background: 'rgba(0,0,0,0.3)' }}>
          <div className="modal-dialog">
            <div className="modal-content" style={{ borderRadius: '16px', border: '1px solid rgba(163,230,53,0.25)' }}>
              <div className="modal-header" style={{ borderBottom: '1px solid rgba(163,230,53,0.25)' }}>
                <h5 className="modal-title" style={{ color: '#14532d' }}>
                  Add Event for {selectedDate && format(selectedDate, 'MMMM d, yyyy')}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowAddEvent(false)}></button>
              </div>
              <div className="modal-body">
                <AddEventForm onAdd={handleAddEvent} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Reminders */}
      {activeReminders.length > 0 && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, minWidth: 320 }}>
          {events.filter(ev => activeReminders.includes(ev.id)).map(ev => (
            <div key={ev.id} className="alert alert-warning shadow mb-2">
              <b>Reminder:</b> Event <b>{ev.title}</b> at <b>{ev.time}</b> is starting soon!
            </div>
          ))}
        </div>
      )}
    </Page>
  );
};

// Simple Add Event Form
const AddEventForm = ({ onAdd }) => {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [type, setType] = useState("meeting");
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (!title || !time) return;
        onAdd({ title, time, type });
      }}
    >
      <div className="mb-3">
        <input
          className="form-control"
          placeholder="Event Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          style={{
            borderColor: '#a3e635',
            borderRadius: '12px',
            padding: '10px 14px'
          }}
        />
      </div>
      <div className="mb-3">
        <input
          className="form-control"
          type="time"
          value={time}
          onChange={e => setTime(e.target.value)}
          style={{
            borderColor: '#a3e635',
            borderRadius: '12px',
            padding: '10px 14px'
          }}
        />
      </div>
      <div className="mb-3">
        <select
          className="form-control"
          value={type}
          onChange={e => setType(e.target.value)}
          style={{
            borderColor: '#a3e635',
            borderRadius: '12px',
            padding: '10px 14px'
          }}
        >
          <option value="meeting">Meeting</option>
          <option value="task">Task</option>
          <option value="demo">Demo</option>
        </select>
      </div>
      <GradientButton type="submit">
        Add Event
      </GradientButton>
    </form>
  );
};

export default CalendarPage;
