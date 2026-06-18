import React, { useMemo } from 'react';

const AttendanceHeatmap = ({ data, year, month, onDayClick }) => {
    // Generate calendar grid for the month
    const calendarDays = useMemo(() => {
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0);
        const daysInMonth = lastDay.getDate();
        const startDayOfWeek = firstDay.getDay();

        const days = [];

        // Add empty cells for days before month starts
        for (let i = 0; i < startDayOfWeek; i++) {
            days.push({ date: null, attendance: null });
        }

        // Add actual days
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month - 1, day);
            const dateStr = `${year}-${month}-${day}`;

            // Calculate attendance percentage for this day
            const dayData = data.filter(r => {
                const rDate = new Date(r.date);
                return rDate.getDate() === day && rDate.getMonth() === month - 1;
            });

            const totalUsers = new Set(data.map(r => r.userId || r.username)).size;
            const presentCount = dayData.reduce((acc, r) => {
                const s = r.status?.toLowerCase();
                if (['present', 'leave', 'permission'].includes(s)) return acc + 1;
                if (s === 'half-day') return acc + 0.5;
                return acc;
            }, 0);

            const percentage = totalUsers > 0 ? (presentCount / totalUsers) * 100 : 0;

            days.push({
                date: day,
                dateObj: date,
                dateStr,
                percentage,
                presentCount,
                totalUsers,
                isSunday: date.getDay() === 0,
                isFuture: date > new Date()
            });
        }

        return days;
    }, [data, year, month]);

    const getColorForPercentage = (percentage, isSunday, isFuture) => {
        if (isSunday) return '#e5e7eb';
        if (isFuture) return '#f9fafb';
        if (percentage >= 90) return '#22c55e';
        if (percentage >= 75) return '#84cc16';
        if (percentage >= 50) return '#facc15';
        if (percentage >= 25) return '#fb923c';
        return '#ef4444';
    };

    return (
        <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom">
                <h6 className="mb-0 fw-bold">
                    <i className="fas fa-calendar-alt me-2 text-primary"></i>
                    Monthly Attendance Heatmap
                </h6>
            </div>
            <div className="card-body">
                {/* Weekday headers */}
                <div className="d-grid mb-2" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center small fw-semibold text-muted">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Calendar grid */}
                <div className="d-grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                    {calendarDays.map((day, idx) => (
                        <div
                            key={idx}
                            className={`text-center p-2 rounded ${day.date ? 'cursor-pointer' : ''}`}
                            style={{
                                backgroundColor: day.date ? getColorForPercentage(day.percentage, day.isSunday, day.isFuture) : 'transparent',
                                minHeight: '40px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: day.date && !day.isFuture ? 'pointer' : 'default',
                                opacity: day.isFuture ? 0.5 : 1,
                                transition: 'transform 0.2s',
                                position: 'relative'
                            }}
                            onClick={() => day.date && !day.isFuture && onDayClick && onDayClick(day)}
                            onMouseEnter={(e) => {
                                if (day.date && !day.isFuture) {
                                    e.currentTarget.style.transform = 'scale(1.1)';
                                    e.currentTarget.style.zIndex = 10;
                                }
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'scale(1)';
                                e.currentTarget.style.zIndex = 1;
                            }}
                            title={day.date ? `${day.dateStr}: ${day.presentCount}/${day.totalUsers} (${day.percentage.toFixed(0)}%)` : ''}
                        >
                            {day.date && (
                                <span className="small fw-semibold" style={{ color: day.percentage > 50 ? 'white' : '#374151' }}>
                                    {day.date}
                                </span>
                            )}
                        </div>
                    ))}
                </div>

                {/* Legend */}
                <div className="mt-3 pt-3 border-top">
                    <div className="d-flex align-items-center justify-content-center flex-wrap gap-3">
                        <span className="small text-muted">Attendance Rate:</span>
                        {[
                            { label: '90%+', color: '#22c55e' },
                            { label: '75-89%', color: '#84cc16' },
                            { label: '50-74%', color: '#facc15' },
                            { label: '25-49%', color: '#fb923c' },
                            { label: '<25%', color: '#ef4444' },
                            { label: 'Sunday', color: '#e5e7eb' }
                        ].map(item => (
                            <div key={item.label} className="d-flex align-items-center gap-1">
                                <div style={{ width: 16, height: 16, backgroundColor: item.color, borderRadius: 2 }}></div>
                                <span className="small">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AttendanceHeatmap;
