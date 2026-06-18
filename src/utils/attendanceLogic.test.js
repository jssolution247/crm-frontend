import { describe, test, expect } from 'vitest';
import { getAttendanceStatus } from './attendanceLogic';

describe('getAttendanceStatus', () => {
    const userJoinedDate = '2026-01-10';
    const contexts = {
        beforeJoined: '2026-01-05',
        afterJoined: '2026-01-15',
        sunday: '2026-01-18', // 2026-01-18 is a Sunday
        future: '2026-12-31',
    };

    test('should return "-" for dates before user joined if no record exists', () => {
        const result = getAttendanceStatus(null, contexts.beforeJoined, userJoinedDate);
        expect(result.text).toBe('-');
    });

    test('should return manual status even if before user joined', () => {
        const record = { status: 'present' };
        const result = getAttendanceStatus(record, contexts.beforeJoined, userJoinedDate);
        expect(result.text).toBe('Present');
    });

    test('should return "Sunday" for Sundays if no record exists', () => {
        const result = getAttendanceStatus(null, contexts.sunday, userJoinedDate);
        expect(result.text).toBe('Sunday');
    });

    test('should return manual status even on Sundays', () => {
        const record = { status: 'present' };
        const result = getAttendanceStatus(record, contexts.sunday, userJoinedDate);
        expect(result.text).toBe('Present');
    });

    test('should return "Permission" for permission status', () => {
        const record = { status: 'permission' };
        const result = getAttendanceStatus(record, contexts.afterJoined, userJoinedDate);
        expect(result.text).toBe('Permission');
    });

    test('should return "Absent" for past dates with no record', () => {
        const result = getAttendanceStatus(null, contexts.afterJoined, userJoinedDate);
        expect(result.text).toBe('Absent');
    });

    test('should return "-" for future dates with no record', () => {
        const result = getAttendanceStatus(null, contexts.future, userJoinedDate);
        expect(result.text).toBe('-');
    });
});
