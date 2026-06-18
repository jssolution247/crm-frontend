import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';

// Async thunks for dashboard data
export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
      const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;

      const [currentMonthRes, previousMonthRes, revenueRes] = await Promise.all([
        api.get(`/appointments/stats?month=${currentMonth}&year=${currentYear}`),
        api.get(`/appointments/stats?month=${previousMonth}&year=${previousYear}`),
        api.get(`/appointments/revenue`)
      ]);

      // Ensure we have valid data
      const currentMonthTotal = currentMonthRes.data && currentMonthRes.data.total !== undefined 
        ? currentMonthRes.data.total 
        : 0;
        
      const previousMonthTotal = previousMonthRes.data && previousMonthRes.data.total !== undefined 
        ? previousMonthRes.data.total 
        : 0;
        
      const currentRevenue = revenueRes.data && revenueRes.data.currentMonth !== undefined 
        ? parseFloat(revenueRes.data.currentMonth) 
        : 0;
        
      const previousRevenue = revenueRes.data && revenueRes.data.previousMonth !== undefined 
        ? parseFloat(revenueRes.data.previousMonth) 
        : 0;

      return {
        stats: {
          currentMonth: currentMonthTotal,
          previousMonth: previousMonthTotal
        },
        revenue: {
          current: currentRevenue,
          previous: previousRevenue
        }
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: {
    stats: {
      currentMonth: 0,
      previousMonth: 0
    },
    revenue: {
      current: 0,
      previous: 0
    },
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch dashboard stats
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload.stats;
        state.revenue = action.payload.revenue;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError } = dashboardSlice.actions;
export default dashboardSlice.reducer;