import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';

// Async thunks for appointments
export const fetchAppointments = createAsyncThunk(
  'appointments/fetchAppointments',
  async (filters, { rejectWithValue }) => {
    try {
      let url = '/appointments';
      
      // For BDM users, use the specific BDM route which returns both created and assigned
      if (filters?.userGroup === 'bdm') {
        url = '/appointments/bdm';
        console.log('Using BDM-specific route:', url);
      }
      // For admin users, use the all route with optional filter
      else if (filters?.userGroup === 'admin') {
        url = filters?.bdmFilter && filters.bdmFilter !== 'all' 
          ? `/appointments/all?createdBy=${filters.bdmFilter}` 
          : '/appointments/all';
      }
      // For telecaller users, use a specific route
      else if (filters?.userGroup === 'user') {
        url = '/appointments/telecaller';
      }
      
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: error.message });
    }
  }
);

export const createAppointment = createAsyncThunk(
  'appointments/createAppointment',
  async (appointmentData, { rejectWithValue }) => {
    try {
      const response = await api.post('/appointments', appointmentData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateAppointment = createAsyncThunk(
  'appointments/updateAppointment',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/appointments/${id}`, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const deleteAppointment = createAsyncThunk(
  'appointments/deleteAppointment',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/appointments/${id}/hard`);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState: {
    items: [],
    loading: false,
    error: null,
    filter: 'all',
  },
  reducers: {
    setFilter: (state, action) => {
      state.filter = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    // Reducer to handle real-time appointment updates from Socket.IO
    appointmentUpdated: (state, action) => {
      const { action: updateAction, appointment } = action.payload;
      
      if (updateAction === 'created') {
        // Add new appointment to the list
        state.items.push(appointment);
      } else if (updateAction === 'updated') {
        // Update existing appointment
        const index = state.items.findIndex(item => item._id === appointment._id);
        if (index !== -1) {
          state.items[index] = appointment;
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch appointments
      .addCase(fetchAppointments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        console.log('[appointmentsSlice] Fetched appointments data:', action.payload);
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create appointment
      .addCase(createAppointment.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      // Update appointment
      .addCase(updateAppointment.fulfilled, (state, action) => {
        const index = state.items.findIndex(item => item._id === action.payload._id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      // Delete appointment
      .addCase(deleteAppointment.fulfilled, (state, action) => {
        state.items = state.items.filter(item => item._id !== action.payload);
      });
  },
});

export const { setFilter, clearError, appointmentUpdated } = appointmentsSlice.actions;
export default appointmentsSlice.reducer;