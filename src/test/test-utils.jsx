import React from 'react';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { BrowserRouter } from 'react-router-dom';
import appointmentsReducer from '../store/appointmentsSlice';
import usersReducer from '../store/usersSlice';
import tasksReducer from '../store/tasksSlice';
import dashboardReducer from '../store/dashboardSlice';
import queriesReducer from '../store/queriesSlice';
import reportsReducer from '../store/reportsSlice';
import { NotificationProvider } from '../contexts/NotificationContext';
import { ChatProvider } from '../contexts/ChatContext';

// Create a custom render function that includes providers
function renderWithProviders(
    ui,
    {
        preloadedState = {},
        store = configureStore({
            reducer: {
                appointments: appointmentsReducer,
                users: usersReducer,
                tasks: tasksReducer,
                dashboard: dashboardReducer,
                queries: queriesReducer,
                reports: reportsReducer,
            },
            preloadedState,
        }),
        ...renderOptions
    } = {}
) {
    function Wrapper({ children }) {
        return (
            <Provider store={store}>
                <BrowserRouter>
                    <NotificationProvider>
                        <ChatProvider>
                            {children}
                        </ChatProvider>
                    </NotificationProvider>
                </BrowserRouter>
            </Provider>
        );
    }
    return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
}

export * from '@testing-library/react';
export { renderWithProviders };
