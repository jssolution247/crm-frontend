import { describe, test, expect, vi } from 'vitest';
import React from 'react';

// Mocks MUST be hoisted before imports of components that use those modules
vi.mock('../api/axios', () => ({
    default: {
        get: vi.fn(() => Promise.resolve({ data: [] })),
        post: vi.fn(() => Promise.resolve({ data: {} })),
        put: vi.fn(() => Promise.resolve({ data: {} })),
        delete: vi.fn(() => Promise.resolve({ data: {} })),
        interceptors: {
            request: { use: vi.fn(), eject: vi.fn() },
            response: { use: vi.fn(), eject: vi.fn() },
        },
        create: vi.fn().mockReturnThis(),
    },
}));

vi.mock('socket.io-client', () => ({
    default: vi.fn(() => ({
        on: vi.fn(),
        off: vi.fn(),
        emit: vi.fn(),
        disconnect: vi.fn(),
    })),
}));

vi.mock('../user/useUser', () => ({
    default: () => ({
        currentUser: { _id: '1', username: 'testuser', userGroup: 'admin' },
        users: [],
        socket: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
        loading: false
    })
}));

vi.mock('recharts', async () => {
    const React = await import('react');
    const Dummy = ({ children }) => React.createElement('div', null, children);
    return {
        default: new Proxy({}, { get: () => Dummy }),
        ResponsiveContainer: Dummy,
        BarChart: Dummy,
        Bar: Dummy,
        XAxis: Dummy,
        YAxis: Dummy,
        CartesianGrid: Dummy,
        Tooltip: Dummy,
        Legend: Dummy,
        LineChart: Dummy,
        Line: Dummy,
        PieChart: Dummy,
        Pie: Dummy,
        Cell: Dummy,
        AreaChart: Dummy,
        Area: Dummy,
        RadialBarChart: Dummy,
        RadialBar: Dummy,
        PolarAngleAxis: Dummy,
        ComposedChart: Dummy,
    };
});

vi.mock('react-leaflet', async () => {
    const React = await import('react');
    const Dummy = ({ children }) => React.createElement('div', null, children);
    return {
        MapContainer: Dummy,
        TileLayer: () => null,
        Marker: Dummy,
        Popup: Dummy,
        Circle: Dummy,
        useMap: () => ({ setView: vi.fn(), flyTo: vi.fn() }),
    };
});

vi.mock('leaflet', () => ({
    icon: vi.fn(),
    divIcon: vi.fn(),
    marker: vi.fn(),
}));

vi.mock('framer-motion', async () => {
    const React = await import('react');
    const Dummy = (props) => React.createElement('div', props);
    return {
        motion: new Proxy({}, { get: () => Dummy }),
        AnimatePresence: ({ children }) => children,
        useMotionValue: () => ({ set: vi.fn(), get: () => 0, onChange: vi.fn() }),
        useTransform: () => ({ get: () => 0 }),
        useSpring: () => ({ get: () => 0 }),
    };
});

import { renderWithProviders } from './test-utils';

// Import pages
import Login from '../pages/Login';
import Register from '../pages/Register';
import Attendance from '../pages/Attendance';
import Leads from '../pages/Leads';
import Tasks from '../pages/Tasks';
import Dashboard from '../pages/Index';

describe('Page Smoke Tests', () => {
    test('Login page renders without crashing', () => {
        renderWithProviders(<Login />);
    });

    test('Register page renders without crashing', () => {
        renderWithProviders(<Register />);
    });

    test('Attendance page renders without crashing', () => {
        renderWithProviders(<Attendance />);
    });

    test('Leads page renders without crashing', () => {
        renderWithProviders(<Leads />);
    });

    test('Tasks page renders without crashing', () => {
        renderWithProviders(<Tasks />);
    });

    test('Dashboard renders without crashing', () => {
        renderWithProviders(<Dashboard />);
    });
});
