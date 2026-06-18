import { configureStore } from '@reduxjs/toolkit';

import appointmentsReducer from './appointmentsSlice';
import usersReducer from './usersSlice';
import tasksReducer from './tasksSlice';
import dashboardReducer from './dashboardSlice';
import queriesReducer from './queriesSlice';
import reportsReducer from './reportsSlice';

export const store = configureStore({
  reducer: {
    appointments: appointmentsReducer,
    users: usersReducer,
    tasks: tasksReducer,
    dashboard: dashboardReducer,
    queries: queriesReducer,
    reports: reportsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        warnAfter: 200,
      },
    }),
});

export default store;