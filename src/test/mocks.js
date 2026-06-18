import { vi } from 'vitest';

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
