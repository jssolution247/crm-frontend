import React, { useEffect, useMemo, useState, useCallback } from "react";
import api from "../api/axios";
import useUser from "../user/useUser";

const pad = (n) => n.toString().padStart(2, "0");
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const getLocalYMD = (val, dateStr) => {
  if (dateStr) return dateStr;
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const isSameLocalDay = (a, b) => {
  const s1 = getLocalYMD(a);
  const s2 = getLocalYMD(b);
  return s1 !== "" && s1 === s2;
};

const getStatus = (r) => {
  if (!r) return "absent";

  // CRITICAL FIX: If status is explicitly 'absent', it overrides everything else
  // This allows admins to mark someone absent even if they accidentally logged in
  if (r.status === 'absent') return "absent";

  // If status is explicitly set to valid status, trust it
  if (r.status && ['present', 'leave', 'permission', 'half-day', 'logged-in'].includes(r.status)) {
    return r.status;
  }

  // Create dynamic status for active sessions > 8 hours
  if (r.loginTime && !r.logoutTime) {
    const login = new Date(r.loginTime);
    const now = new Date();
    // Only apply if same day
    if (isSameLocalDay(login, now)) {
      const diffHours = (now - login) / (1000 * 60 * 60);
      if (diffHours >= 8) return "present";
    }
  }

  if (r.loginTime && r.logoutTime) return "present";
  if (r.loginTime) return "logged-in";

  if (typeof r.totalHours === 'number') {
    if (r.totalHours > 0) return "leave";
  }
  return "absent";
};


const StatCard = ({ title, value, sub, icon, gradient }) => (
  <div
    className="card shadow-sm border-0 h-100"
    style={{
      background: gradient || 'white',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      cursor: 'pointer'
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)';
      e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.1)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = '';
    }}
  >
    <div className="card-body">
      <div className="d-flex justify-content-between align-items-start mb-2">
        <div className="text-secondary fw-semibold small">{title}</div>
        {icon && (
          <div
            className="rounded-circle d-flex align-items-center justify-content-center"
            style={{
              width: 40,
              height: 40,
              backgroundColor: 'rgba(255,255,255,0.9)',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            <i className={`fas ${icon} text-primary`}></i>
          </div>
        )}
      </div>
      <div className="h3 mb-0 text-dark" style={{ fontWeight: 700 }}>{value}</div>
      {sub && <div className="text-muted small mt-1">{sub}</div>}
    </div>
  </div>
);

export default function AttendanceDashboard({
  onViewCalendar,
  chartOnly = false,
  cardHeight = 420,
  showHeader = true,
  framed = true,
  selectedMonth,
  selectedYear,
  socket,
  preFetchedUsers,
  preFetchedData
}) {
  const { currentUser } = useUser();
  const [users, setUsers] = useState(preFetchedUsers || []);
  const [monthData, setMonthData] = useState(preFetchedData || []);
  const [loading, setLoading] = useState(!preFetchedData);
  const [checking, setChecking] = useState(false);

  // Use passed month/year or default to current
  const effectiveMonth = selectedMonth || (new Date().getMonth() + 1);
  const effectiveYear = selectedYear || new Date().getFullYear();

  const today = useMemo(() => {
    return new Date();
  }, []);

  // Weekly overview (Mon-Sun of current week)
  const weekDays = useMemo(() => {
    const start = new Date(today);
    const day = start.getDay(); // 0 Sun
    const diffToMon = (day === 0 ? -6 : 1) - day;
    start.setDate(start.getDate() + diffToMon);
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i);
      return d;
    });
  }, [today]);

  // Update local state when props change
  useEffect(() => {
    if (preFetchedUsers) setUsers(preFetchedUsers);
    if (preFetchedData) {
      setMonthData(preFetchedData);
      setLoading(false);
    }
  }, [preFetchedUsers, preFetchedData]);

  const fetchAll = useCallback(async () => {
    // If we have non-empty pre-fetched data, skip fetching to avoid redundant calls
    if (preFetchedData && preFetchedData.length > 0 && !loading) return;

    setLoading(true);
    try {
      // Fetch the ENTIRE month's data
      const startOfRange = new Date(effectiveYear, effectiveMonth - 1, 1);
      startOfRange.setHours(0, 0, 0, 0);

      const endOfRange = new Date(effectiveYear, effectiveMonth, 0); // End of month
      endOfRange.setHours(23, 59, 59, 999);

      const usersReq = preFetchedUsers ? { data: preFetchedUsers } : api.get("/users/all").catch(() => ({ data: null }));

      // Fetch data for the range
      const rangeDataRes = await api.get(`/attendance/range`, {
        params: {
          start: startOfRange.toISOString(),
          end: endOfRange.toISOString()
        }
      }).then(r => r.data).catch(() => []);

      const uRes = await usersReq;
      const list = Array.isArray(uRes?.data) ? uRes.data : (Array.isArray(uRes) ? uRes : (currentUser ? [currentUser] : []));

      setUsers(list);
      setMonthData(Array.isArray(rangeDataRes) ? rangeDataRes : []);
    } catch (fetchError) {
      console.error("Dashboard fetch error", fetchError);
      setUsers(currentUser ? [currentUser] : []);
      setMonthData([]);
    } finally { setLoading(false); }
  }, [currentUser, effectiveMonth, effectiveYear, preFetchedUsers, preFetchedData, weekDays]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Real-time updates: listen for global attendance updates
  useEffect(() => {
    const handler = () => fetchAll();
    window.addEventListener('attendance-updated', handler);

    // Also listen for socket events if available
    let socketListener;
    if (socket) {
      socketListener = (data) => {
        setTimeout(() => fetchAll(), 100);
      };
      socket.on('attendanceUpdated', socketListener);
    }

    return () => {
      window.removeEventListener('attendance-updated', handler);
      if (socket && socketListener) {
        socket.off('attendanceUpdated', socketListener);
      }
    };
  }, [fetchAll, socket]);

  // Polling every 30 seconds to keep data fresh
  useEffect(() => {
    const id = setInterval(() => fetchAll(), 30000);
    return () => clearInterval(id);
  }, [fetchAll]);

  const todaysRecords = useMemo(() => {
    return monthData.filter(r => isSameLocalDay(r.date, today));
  }, [monthData, today]);

  // Unified helper to get a string ID/Key for a user or record
  const getUKey = useCallback((obj) => {
    if (!obj) return "";
    const id = obj._id || obj.userId || obj.id;
    if (id) return String(id);
    return String(obj.username || "").toLowerCase().trim();
  }, []);

  // Performance Optimization: Build a nested map [UKey][YMD]
  const recordMap = useMemo(() => {
    const map = new Map();
    monthData.forEach(r => {
      const uKey = getUKey(r);
      if (!uKey) return;
      if (!map.has(uKey)) map.set(uKey, new Map());
      const ymd = getLocalYMD(r.date, r.dateStr);
      const existing = map.get(uKey).get(ymd);
      const precedence = { 'present': 4, 'leave': 3, 'permission': 3, 'half-day': 3, 'logged-in': 2, 'absent': 1 };
      if (!existing || precedence[getStatus(r)] > precedence[getStatus(existing)]) {
        map.get(uKey).set(ymd, r);
      }
    });
    return map;
  }, [monthData, getUKey]);

  // Build a per-user status map for today to avoid double counting
  const statusPrecedence = { 'present': 4, 'leave': 3, 'permission': 3, 'half-day': 3, 'logged-in': 2, 'absent': 1 };
  const todayByUser = useMemo(() => {
    const map = new Map();
    users.forEach(u => {
      const uKey = getUKey(u);
      const ymd = getLocalYMD(today, null);
      const rec = recordMap.get(uKey)?.get(ymd);
      map.set(uKey, getStatus(rec));
    });
    return map;
  }, [users, recordMap, getUKey, today]);

  const myUsername = currentUser?.username;
  const myRecsToday = useMemo(() => todaysRecords.filter(r => r.username === myUsername), [todaysRecords, myUsername]);
  const hasOpenSession = useMemo(() => myRecsToday.some(r => r.loginTime && !r.logoutTime), [myRecsToday]);
  const myStatus = todayByUser.get(myUsername);
  const canCheckIn = useMemo(() => !hasOpenSession && !['present', 'leave', 'permission', 'logged-in'].includes(myStatus || 'absent'), [hasOpenSession, myStatus]);
  const canCheckOut = useMemo(() => hasOpenSession, [hasOpenSession]);

  const totalEmployees = users.length;
  const presentToday = useMemo(() => {
    let count = 0;
    users.forEach(u => {
      const st = todayByUser.get(getUKey(u));
      if (st && ["present", "leave", "permission", "logged-in"].includes(st)) count++;
    });
    return count;
  }, [users, todayByUser, getUKey]);
  const absentToday = useMemo(() => Math.max(0, totalEmployees - presentToday), [totalEmployees, presentToday]);
  const avgCheckIn = useMemo(() => {
    const times = todaysRecords.map(r => r.loginTime).filter(Boolean).map(t => new Date(t));
    if (!times.length) return "-";
    const avg = new Date(times.reduce((s, d) => s + d.getTime(), 0) / times.length);
    return `${pad(avg.getHours())}:${pad(avg.getMinutes())} ${avg.getHours() >= 12 ? "PM" : "AM"}`;
  }, [todaysRecords]);


  const weeklyCounts = useMemo(() => {
    return weekDays.map((d, idx) => {
      const ymd = getLocalYMD(d, null);
      let present = 0;
      let absent = 0;
      const isFuture = d > today;

      users.forEach(u => {
        if (isFuture) return;
        const uKey = getUKey(u);
        const rec = recordMap.get(uKey)?.get(ymd);
        const st = getStatus(rec);
        if (["present", "leave", "permission", "logged-in"].includes(st)) present++;
        else {
          if (u.createdAt && new Date(d) < new Date(u.createdAt).setHours(0, 0, 0, 0)) return;
          absent++;
        }
      });
      return { d, present, absent };
    });
  }, [users, recordMap, weekDays, today]);

  // Fix the monthly totals calculation to match Attendance.jsx logic
  const calculateMonthlyTotals = useCallback((user, allAttendanceData) => {
    // Use the same approach as in Attendance.jsx
    const currentYear = effectiveYear;
    const currentMonth = effectiveMonth;


    // Create an array of all dates in the current month
    const currentDate = new Date(currentYear, currentMonth - 1, 1);
    const endDate = new Date(currentYear, currentMonth, 0);
    const datesInMonth = [];

    // Parse Joined Date
    let joinedDate = null;
    if (user.createdAt) {
      joinedDate = new Date(user.createdAt);
      joinedDate.setHours(0, 0, 0, 0);
    }

    while (currentDate <= endDate) {
      datesInMonth.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }

    let monthlyPresent = 0;
    let monthlyAbsent = 0;
    let totalWorkingDays = 0;
    let totalSundays = 0;

    // Use the same logic as in Attendance.jsx for consistency
    datesInMonth.forEach(date => {
      // Create a normalized date for comparison
      const normalizedDate = new Date(date);
      normalizedDate.setHours(0, 0, 0, 0);

      // Check Joined Date logic (Vital Fix)
      if (joinedDate && normalizedDate < joinedDate) {
        return; // Skip dates before joining
      }

      // Check if the date is a Sunday (holiday)
      const isSunday = normalizedDate.getDay() === 0;

      if (isSunday) {
        totalSundays++;
        return;
      }

      totalWorkingDays++;

      // Check if this is a future date
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const isFuture = normalizedDate > today;

      const ymd = getLocalYMD(normalizedDate, null);
      const uKey = getUKey(user);
      const rec = recordMap.get(uKey)?.get(ymd);
      const status = getStatus(rec);

      // Use the calculated status which already handles 'absent' override logic
      if (["present", "leave", "permission", "logged-in"].includes(status)) {
        monthlyPresent++;
      } else if (status === "half-day") {
        monthlyPresent += 0.5;
        monthlyAbsent += 0.5;
      } else if (status === "absent" && !isFuture) {
        // Only count absent if it is NOT a future date
        monthlyAbsent++;
      }
    });

    return { monthlyPresent, monthlyAbsent, totalWorkingDays, totalSundays };
  }, [effectiveMonth, effectiveYear, recordMap, getUKey]);

  const handleCheck = async (action) => {
    if (!currentUser?._id) return;
    try {
      setChecking(true);
      await api.post(`/attendance/${action}`, { userId: currentUser._id });
      await fetchAll();
      window.dispatchEvent(new Event('attendance-updated'));
    } catch (checkError) {
      alert(`Failed to ${action === 'login' ? 'check in' : 'check out'}`);
      console.error("Check error:", checkError);
    } finally { setChecking(false); }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" role="status" />
        <div className="mt-2">Loading dashboard...</div>
      </div>
    );
  }

  // If only the weekly chart is requested, render just that card
  if (chartOnly) {
    // Render only inner chart content when not framed
    if (!framed) {
      return (
        <div style={{ height: cardHeight, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div
            className="d-flex align-items-end"
            style={{
              gap: 16,
              height: Math.max(200, cardHeight - 20),
              padding: '8px 4px 0',
              background:
                'linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 44px no-repeat, linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 88px no-repeat',
              borderRadius: 8,
              width: '100%'
            }}
          >
            {weekDays.map((d, i) => {
              const chartH = Math.max(160, cardHeight - 60);
              const label = d.toLocaleDateString('en-US', { weekday: 'short' });
              const isFuture = d > today;
              if (isFuture) {
                return (
                  <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64, opacity: 0.5 }}>
                    <div className="mx-auto" style={{ height: chartH }} />
                    <div className="small mt-2 text-muted">{label}</div>
                  </div>
                );
              }
              const wc = weeklyCounts.find(x => x.d.getTime() === d.getTime()) || { present: 0, absent: 0 };
              const total = Math.max(1, wc.present + wc.absent);
              const pH = Math.round((wc.present / total) * chartH);
              const aH = Math.round((wc.absent / total) * chartH);
              return (
                <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64 }}>
                  <div className="position-relative mx-auto" style={{ height: chartH, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <div title={`Present ${wc.present}`} style={{ width: 20, height: pH, background: '#22c55e', borderRadius: 6, boxShadow: '0 2px 6px rgba(34,197,94,0.35)' }} />
                    <div title={`Absent ${wc.absent}`} style={{ width: 20, height: aH, background: '#ef4444', borderRadius: 6, boxShadow: '0 2px 6px rgba(239,68,68,0.35)' }} />
                    <div className="position-absolute w-100" style={{ top: -4, left: 0 }}>
                      <div className="d-flex justify-content-center" style={{ gap: 8 }}>
                        <span className="badge" style={{ background: '#e9f9ef', color: '#10753a' }}>{wc.present}</span>
                        <span className="badge" style={{ background: '#fdeaea', color: '#7a1d1d' }}>{wc.absent}</span>
                      </div>
                    </div>
                  </div>
                  <div className="small mt-2 text-muted">{label}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 small" style={{ color: '#6b7280' }}>
            <span className="me-3 align-middle">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#22c55e', marginRight: 6 }} />
              Present
            </span>
            <span className="align-middle">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#ef4444', marginRight: 6 }} />
              Absent
            </span>
          </div>
        </div>
      );
    }
    // Framed (default) card rendering
    return (
      <div className="pro-card h-100" style={{ height: cardHeight, overflow: 'hidden' }}>
        {showHeader && (
          <div className="pro-card-header d-flex justify-content-between align-items-center" style={{ background: '#fff', position: 'relative', zIndex: 1, borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
            <span className="fw-semibold">Weekly Attendance Overview</span>
            {onViewCalendar && (
              <button className="btn btn-outline-secondary btn-sm" onClick={onViewCalendar}>
                View Summary
              </button>
            )}
          </div>
        )}
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 0 }}>
          {/** Determine chart area height based on cardHeight to avoid overlap */}
          {/* Chart Area */}
          <div
            className="d-flex align-items-end"
            style={{
              gap: 16,
              height: Math.max(200, cardHeight - 160),
              padding: '8px 4px 0',
              background:
                'linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 44px no-repeat, linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 88px no-repeat',
              borderRadius: 8,
              width: '100%'
            }}
          >
            {weekDays.map((d, i) => {
              const chartH = Math.max(160, cardHeight - 200);
              const label = d.toLocaleDateString('en-US', { weekday: 'short' });
              const isFuture = d > today;
              if (isFuture) {
                return (
                  <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64, opacity: 0.5 }}>
                    <div className="mx-auto" style={{ height: chartH }} />
                    <div className="small mt-2 text-muted">{label}</div>
                  </div>
                );
              }
              const wc = weeklyCounts.find(x => x.d.getTime() === d.getTime()) || { present: 0, absent: 0 };
              const total = Math.max(1, wc.present + wc.absent);
              const pH = Math.round((wc.present / total) * chartH);
              const aH = Math.round((wc.absent / total) * chartH);
              return (
                <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64 }}>
                  <div className="position-relative mx-auto" style={{ height: chartH, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <div title={`Present ${wc.present}`} style={{ width: 20, height: pH, background: '#22c55e', borderRadius: 6, boxShadow: '0 2px 6px rgba(34,197,94,0.35)' }} />
                    <div title={`Absent ${wc.absent}`} style={{ width: 20, height: aH, background: '#ef4444', borderRadius: 6, boxShadow: '0 2px 6px rgba(239,68,68,0.35)' }} />
                    <div className="position-absolute w-100" style={{ top: -4, left: 0 }}>
                      <div className="d-flex justify-content-center" style={{ gap: 8 }}>
                        <span className="badge" style={{ background: '#e9f9ef', color: '#10753a' }}>{wc.present}</span>
                        <span className="badge" style={{ background: '#fdeaea', color: '#7a1d1d' }}>{wc.absent}</span>
                      </div>
                    </div>
                  </div>
                  <div className="small mt-2 text-muted">{label}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 small" style={{ color: '#6b7280' }}>
            <span className="me-3 align-middle">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#22c55e', marginRight: 6 }} />
              Present
            </span>
            <span className="align-middle">
              <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#ef4444', marginRight: 6 }} />
              Absent
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="row g-3">
      <div className="col-6 col-md-3"><StatCard title="Total Employees" value={totalEmployees} /></div>
      <div className="col-6 col-md-3"><StatCard title="Present Today" value={presentToday} /></div>
      <div className="col-6 col-md-3"><StatCard title="Absent Today" value={absentToday} /></div>
      <div className="col-6 col-md-3"><StatCard title="Avg. Check-in" value={avgCheckIn} /></div>

      <div className="col-lg-8">
        <div className="pro-card h-100">
          <div className="pro-card-header d-flex justify-content-between align-items-center">
            <span className="fw-semibold">Weekly Attendance Overview</span>
            {onViewCalendar && (
              <button className="btn btn-outline-secondary btn-sm" onClick={onViewCalendar}>
                View Summary
              </button>
            )}
          </div>
          <div className="card-body">
            {/* Modern bar chart without external libs */}
            <div
              className="d-flex align-items-end"
              style={{
                gap: 16,
                height: 220,
                padding: '8px 4px 0',
                background:
                  'linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 44px no-repeat, linear-gradient(to top, rgba(0,0,0,0.04) 1px, transparent 1px) 0 100%/100% 88px no-repeat',
                borderRadius: 8,
                width: '100%'
              }}
            >
              {weekDays.map((d, i) => {
                const chartH = 180;
                const label = d.toLocaleDateString('en-US', { weekday: 'short' });
                const isFuture = d > today;
                if (isFuture) {
                  // Empty placeholder to preserve spacing
                  return (
                    <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64, opacity: 0.5 }}>
                      <div className="mx-auto" style={{ height: chartH }} />
                      <div className="small mt-2 text-muted">{label}</div>
                    </div>
                  );
                }
                const wc = weeklyCounts.find(x => x.d.getTime() === d.getTime()) || { present: 0, absent: 0 };
                const total = Math.max(1, wc.present + wc.absent);
                const pH = Math.round((wc.present / total) * chartH);
                const aH = Math.round((wc.absent / total) * chartH);
                return (
                  <div key={i} className="text-center" style={{ flex: '1 1 80px', minWidth: 64 }}>
                    <div className="position-relative mx-auto" style={{ height: chartH, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                      <div
                        title={`Present ${wc.present}`}
                        style={{ width: 20, height: pH, background: '#22c55e', borderRadius: 6, boxShadow: '0 2px 6px rgba(34,197,94,0.35)' }}
                      />
                      <div
                        title={`Absent ${wc.absent}`}
                        style={{ width: 20, height: aH, background: '#ef4444', borderRadius: 6, boxShadow: '0 2px 6px rgba(239,68,68,0.35)' }}
                      />
                      <div className="position-absolute w-100" style={{ top: -4, left: 0 }}>
                        <div className="d-flex justify-content-center" style={{ gap: 8 }}>
                          <span className="badge" style={{ background: '#e9f9ef', color: '#10753a' }}>{wc.present}</span>
                          <span className="badge" style={{ background: '#fdeaea', color: '#7a1d1d' }}>{wc.absent}</span>
                        </div>
                      </div>
                    </div>
                    <div className="small mt-2 text-muted">{label}</div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 small" style={{ color: '#6b7280' }}>
              <span className="me-3 align-middle">
                <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#22c55e', marginRight: 6 }} />
                Present
              </span>
              <span className="align-middle">
                <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 10, background: '#ef4444', marginRight: 6 }} />
                Absent
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        <div className="card shadow-sm border-0 h-100">
          <div className="card-header bg-white border-bottom-0 fw-bold py-3">Mark Your Attendance</div>
          <div className="card-body d-flex flex-column align-items-center justify-content-center">
            <div className="display-6 mb-1 text-dark fw-bold">{new Date().toLocaleTimeString()}</div>
            <div className="text-secondary mb-4">{new Date().toDateString()}</div>
            <div className="d-flex gap-2 w-100 justify-content-center">
              <button
                disabled={checking || !canCheckIn}
                className="btn btn-success btn-lg px-4"
                onClick={() => handleCheck('login')}
              >
                Check In
              </button>
              <button
                disabled={checking || !canCheckOut}
                className="btn btn-outline-danger btn-lg px-4"
                onClick={() => handleCheck('logout')}
              >
                Check Out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12">
        <div className="pro-card">
          <div className="pro-card-header d-flex justify-content-between align-items-center">
            <span className="fw-semibold">Today's Status & Monthly Overview</span>
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                setLoading(true);
                fetchAll();
              }}
              title="Refresh Data"
            >
              <i className="fas fa-sync-alt" />
            </button>
          </div>
          <div className="table-responsive">
            <table className="table table-sm table-striped mb-0">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Status</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Total Working Days</th>
                  <th>Total Sundays</th>
                  <th
                    style={{
                      position: "sticky",
                      right: 80,
                      background: "#d1e7dd",
                      color: "#0f5132",
                      zIndex: 12,
                      width: 80,
                      minWidth: 80,
                      textAlign: "center",
                      boxShadow: "-2px 0 4px rgba(0,0,0,0.08)",
                    }}
                  >
                    Total P
                  </th>
                  <th
                    style={{
                      position: "sticky",
                      right: 0,
                      background: "#f8d7da",
                      color: "#842029",
                      zIndex: 12,
                      width: 80,
                      minWidth: 80,
                      textAlign: "center",
                      boxShadow: "-2px 0 4px rgba(0,0,0,0.08)",
                    }}
                  >
                    Total A
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const uKey = getUKey(u);
                  const ymdToday = getLocalYMD(today);
                  const st = todayByUser.get(uKey) || 'absent';
                  // Pick a representative record for displaying times
                  const rec = recordMap.get(uKey)?.get(ymdToday);

                  // Calculate monthly totals using the corrected function
                  const { monthlyPresent, monthlyAbsent, totalWorkingDays, totalSundays } = calculateMonthlyTotals(u, monthData);

                  return (
                    <tr key={u._id || u.username}>
                      <td>{u.name || u.username}</td>
                      <td>
                        <span className={`badge ${st === 'present' || st === 'logged-in' ? 'bg-success' : st === 'absent' ? 'bg-danger' : st === 'leave' ? 'bg-warning' : st === 'permission' ? 'bg-primary' : st === 'half-day' ? 'bg-info' : 'bg-secondary'}`}>
                          {st === 'permission' ? 'PR' : st === 'half-day' ? 'H/D' : st === 'logged-in' ? 'P' : st?.[0]?.toUpperCase()}
                        </span>
                      </td>
                      <td>{rec?.loginTime ? new Date(rec.loginTime).toLocaleTimeString() : '-'}</td>
                      <td>{rec?.logoutTime ? new Date(rec.logoutTime).toLocaleTimeString() : '-'}</td>
                      <td className="text-center">{totalWorkingDays}</td>
                      <td className="text-center">{totalSundays}</td>
                      <td
                        style={{
                          position: "sticky",
                          right: 80,
                          background: "#d1e7dd",
                          color: "#0f5132",
                          fontWeight: 600,
                          textAlign: "center",
                          zIndex: 8,
                          width: 80,
                          minWidth: 80,
                          boxShadow: "-2px 0 4px rgba(0,0,0,0.04)",
                        }}
                      >
                        {Number.isInteger(monthlyPresent) ? monthlyPresent : Math.floor(monthlyPresent) === 0 ? "1/2" : `${Math.floor(monthlyPresent)} 1/2`}
                      </td>
                      <td
                        style={{
                          position: "sticky",
                          right: 0,
                          background: "#f8d7da",
                          color: "#842029",
                          fontWeight: 600,
                          textAlign: "center",
                          zIndex: 8,
                          width: 80,
                          minWidth: 80,
                          boxShadow: "-2px 0 4px rgba(0,0,0,0.04)",
                        }}
                      >
                        {Number.isInteger(monthlyAbsent) ? monthlyAbsent : Math.floor(monthlyAbsent) === 0 ? "1/2" : `${Math.floor(monthlyAbsent)} 1/2`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
