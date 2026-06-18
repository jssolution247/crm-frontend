export const pad = (n) => n.toString().padStart(2, "0");

export const parseDateToLocal = (v) => {
    if (!v) return null;
    if (v instanceof Date) return v;
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        const [y, m, d] = v.split("-").map((s) => parseInt(s, 10));
        return new Date(y, m - 1, d);
    }
    return new Date(v);
};

export const formatDateToLocalString = (date) => {
    if (!date) return "";
    const d = date instanceof Date ? date : parseDateToLocal(date);
    const y = d.getFullYear();
    const m = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    return `${y}-${m}-${day}`;
};

export const getDateKey = (date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export const isSameLocalDay = (a, b) => {
    const d1 = new Date(a); d1.setHours(0, 0, 0, 0);
    const d2 = new Date(b); d2.setHours(0, 0, 0, 0);
    return d1.getTime() === d2.getTime();
};

export const getAttendanceStatus = (record) => {
    if (!record) return { text: "Absent", className: "bg-danger", status: "absent" };

    // Prioritize explicit status
    if (record.status) {
        const statusMap = {
            present: { text: "Present", className: "bg-success" },
            "logged-in": { text: "Logged In", className: "bg-warning text-dark" },
            leave: { text: "Leave", className: "bg-warning text-dark" },
            permission: { text: "Permission", className: "bg-info" },
            absent: { text: "Absent", className: "bg-danger" },
        };
        // Dynamic check for logged-in > 8 hours to show as Present
        if (record.status === 'logged-in' && record.loginTime && !record.logoutTime) {
            const login = new Date(record.loginTime);
            const now = new Date();
            if (login.getDate() === now.getDate()) {
                const diffHours = (now - login) / (1000 * 60 * 60);
                if (diffHours >= 8) return { text: "Present", className: "bg-success", status: "present" };
            }
        }
        return { ...statusMap[record.status], status: record.status } || { text: "Absent", className: "bg-danger", status: "absent" };
    }

    // Fallback logic for records without explicit status
    if (record.loginTime && record.logoutTime)
        return { text: "Present", className: "bg-success", status: "present" };

    if (record.loginTime)
        return { text: "Logged In", className: "bg-warning text-dark", status: "logged-in" };

    if (record.totalHours > 0)
        return record.totalHours >= 8
            ? { text: "Present", className: "bg-success", status: "present" }
            : { text: "Leave", className: "bg-warning text-dark", status: "leave" };

    const recordDate = new Date(record.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    recordDate.setHours(0, 0, 0, 0);

    return recordDate > today
        ? { text: "Not Logged In", className: "bg-secondary", status: "future" }
        : { text: "Absent", className: "bg-danger", status: "absent" };
};

/**
 * Calculates monthly attendance stats for a user
 * @param {Object} user 
 * @param {Array} monthRecords 
 * @param {Number} year 
 * @param {Number} month 
 */
export const calculateMonthlyStats = (user, monthRecords, year, month) => {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const datesInMonth = [];
    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
        datesInMonth.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
    }

    // Map user records for O(1) access
    const userRecs = monthRecords.filter(r => r.username === user.username);
    const recordMap = {};
    userRecs.forEach(r => {
        const k = getDateKey(new Date(r.date));
        recordMap[k] = r;
    });

    let monthlyPresent = 0;
    let monthlyAbsent = 0;

    datesInMonth.forEach(date => {
        if (date.getDay() === 0) return; // Skip Sundays

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);
        if (date > today) return; // Skip future

        const key = getDateKey(date);
        const rec = recordMap[key];

        // Determine status
        // Use getAttendanceStatus helper but extract just the status string code
        let status = 'absent';
        if (rec) {
            const s = getAttendanceStatus(rec);
            status = s.status; // 'present', 'logged-in', 'leave', 'permission', 'absent'
        }

        if (['present', 'leave', 'permission', 'logged-in'].includes(status)) {
            monthlyPresent++;
        } else {
            monthlyAbsent++;
        }
    });

    return { monthlyPresent, monthlyAbsent };
};
