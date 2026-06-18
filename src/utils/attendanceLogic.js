
// Logic to determine status badge
// Extracts complexity from Attendance.jsx for better testability

/**
 * Normalizes a date to YYYY-MM-DD
 */
export const getLocalYMD = (val, dateStr) => {
    if (dateStr) return dateStr;
    if (!val) return "";
    const d = new Date(val);
    if (isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/**
 * Determines the attendance status for a given record and context
 */
export const getAttendanceStatus = (record, contextDate, userJoinedDate) => {
    // 1. Explicit record checks MUST come first to allow manual overrides for any date
    if (record && Object.keys(record).length > 0) {
        // Explicit 'absent' overrides everything
        if (record.status === 'absent') return { text: "Absent", className: "bg-danger" };

        if (record.status) {
            const s = record.status.toLowerCase();
            if (s === 'present') return { text: "Present", className: "bg-success" };
            if (s === 'leave') return { text: "Leave", className: "bg-warning text-dark" };
            if (s === 'permission') return { text: "Permission", className: "bg-primary" };
            if (s === 'half-day') return { text: "Half Day", className: "bg-info text-dark" };
            if (s === 'logged-in') return { text: "Present", className: "bg-success" };
        }

        // Dynamic status for active sessions > 8 hours
        if (record.loginTime && !record.logoutTime) {
            const login = new Date(record.loginTime);
            const now = new Date();
            const ymd = getLocalYMD(record.date, record.dateStr);
            const contextYmd = getLocalYMD(contextDate, null);

            if (ymd === contextYmd) {
                const diffHours = (now - login) / (1000 * 60 * 60);
                if (diffHours >= 8) return { text: "Present", className: "bg-success" };
            }
        }

        // Fallbacks for records
        if (record.loginTime && record.logoutTime) return { text: "Present", className: "bg-success" };
        if (record.loginTime) return { text: "Present", className: "bg-success" };

        if (typeof record.totalHours === 'number' && record.totalHours > 0) {
            return { text: "Leave", className: "bg-warning text-dark" };
        }
    }

    // 2. Date-based defaults if no record exists or no explicit status matched

    // Check if date is before user joined
    if (userJoinedDate && contextDate) {
        const joined = new Date(userJoinedDate);
        joined.setHours(0, 0, 0, 0);
        const cDate = new Date(contextDate);
        cDate.setHours(0, 0, 0, 0);
        if (cDate < joined) return { text: "-", className: "text-muted opacity-25" };
    }

    // Check if it's a Sunday (holiday)
    if (contextDate) {
        const cDate = new Date(contextDate);
        if (cDate.getDay() === 0) {
            return { text: "Sunday", className: "bg-secondary text-white" };
        }
    }

    // Final fallback (no record)
    if (contextDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const cDate = new Date(contextDate);
        cDate.setHours(0, 0, 0, 0);

        // If future date, show dash
        if (cDate > today) return { text: "-", className: "bg-secondary opacity-50" };
    }

    return { text: "Absent", className: "bg-danger" };
};
