import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';

const initialState = {
  queries: [],
  loading: false,
  error: null,
};

// Async thunks
export const fetchQueries = createAsyncThunk('queries/fetchQueries', async (_, { rejectWithValue }) => {
  try {
    console.log('Fetching queries from:', `${api.defaults.baseURL}/queries`);
    const token = localStorage.getItem('accessToken');
    console.log('Token available:', !!token);

    const res = await api.get('/queries');
    console.log('Queries fetched successfully:', res.data);
    return res.data;
  } catch (err) {
    console.error('Error fetching queries:', err);
    console.error('Error response:', err.response);
    console.error('Error request:', err.request);

    // Check if it's an authentication error
    if (err.response && err.response.status === 401) {
      // Clear local storage and redirect to login
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
      return rejectWithValue('Authentication required');
    }

    return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch queries');
  }
});

export const addQuery = createAsyncThunk('queries/addQuery', async (queryData, { rejectWithValue }) => {
  try {
    const res = await api.post('/queries', queryData);
    return res.data;
  } catch (err) {
    console.error('Error adding query:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const updateQuery = createAsyncThunk('queries/updateQuery', async ({ id, data }, { rejectWithValue }) => {
  try {
    const res = await api.put(`/queries/${id}`, data);
    return res.data;
  } catch (err) {
    console.error('Error updating query:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const assignQuery = createAsyncThunk('queries/assignQuery', async ({ id, assignedTo }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/queries/${id}/assign`, { assignedTo });
    return res.data;
  } catch (err) {
    console.error('Error assigning query:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const updateDaysToComplete = createAsyncThunk('queries/updateDaysToComplete', async ({ id, daysToComplete }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/queries/${id}/days`, { daysToComplete });
    return res.data;
  } catch (err) {
    console.error('Error updating days to complete:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const updateQueryStatus = createAsyncThunk('queries/updateStatus', async ({ id, status }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/queries/${id}/status`, { status });
    return res.data;
  } catch (err) {
    console.error('Error updating status:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

export const deleteQuery = createAsyncThunk('queries/deleteQuery', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/queries/${id}`);
    return id; // Return id to filter out from state
  } catch (err) {
    console.error('Error deleting query:', err);
    return rejectWithValue(err.response?.data?.message || err.message);
  }
});

const queriesSlice = createSlice({
  name: 'queries',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch queries
      .addCase(fetchQueries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQueries.fulfilled, (state, action) => {
        state.loading = false;
        state.queries = action.payload;
      })
      .addCase(fetchQueries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Fetch queries rejected:', action.payload);
      })

      // Add query
      .addCase(addQuery.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addQuery.fulfilled, (state, action) => {
        state.loading = false;
        state.queries.push(action.payload);
      })
      .addCase(addQuery.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Add query rejected:', action.payload);
      })

      // Assign query
      .addCase(assignQuery.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(assignQuery.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Assign query fulfilled:', action.payload);
        const idx = state.queries.findIndex(q => q._id === action.payload._id);
        if (idx !== -1) state.queries[idx] = action.payload;
      })
      .addCase(assignQuery.rejected, (state, action) => {
        state.loading = false;
        console.error('Assign query rejected:', action.payload);
        state.error = action.payload;
      })

      // Update days to complete
      .addCase(updateDaysToComplete.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateDaysToComplete.fulfilled, (state, action) => {
        state.loading = false;
        const idx = state.queries.findIndex(q => q._id === action.payload._id);
        if (idx !== -1) state.queries[idx] = action.payload;
      })
      .addCase(updateDaysToComplete.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Update days rejected:', action.payload);
      })

      // Update status
      .addCase(updateQueryStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateQueryStatus.fulfilled, (state, action) => {
        state.loading = false;
        const idx = state.queries.findIndex(q => q._id === action.payload._id);
        if (idx !== -1) state.queries[idx] = action.payload;
      })
      .addCase(updateQueryStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Update status rejected:', action.payload);
      })

      // Delete query
      .addCase(deleteQuery.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteQuery.fulfilled, (state, action) => {
        state.loading = false;
        state.queries = state.queries.filter(q => q._id !== action.payload);
      })
      .addCase(deleteQuery.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Delete query rejected:', action.payload);
      });
  },
});


export const { clearError } = queriesSlice.actions;
export default queriesSlice.reducer;