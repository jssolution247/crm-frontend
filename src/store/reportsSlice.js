import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/axios';

const initialState = {
    reports: [],
    loading: false,
    error: null,
    successMessage: null
};

// Fetch reports (Admin gets all, Tech gets theirs)
export const fetchReports = createAsyncThunk('reports/fetchReports', async (_, { rejectWithValue }) => {
    try {
        const res = await api.get('/reports');
        return res.data;
    } catch (err) {
        return rejectWithValue(err.response?.data?.message || err.message);
    }
});

// Add a new report
export const addReport = createAsyncThunk('reports/addReport', async (reportData, { rejectWithValue }) => {
    try {
        const res = await api.post('/reports', reportData);
        return res.data;
    } catch (err) {
        return rejectWithValue(err.response?.data?.message || err.message);
    }
});

// Update a report
export const updateReport = createAsyncThunk('reports/updateReport', async ({ id, data }, { rejectWithValue }) => {
    try {
        const res = await api.put(`/reports/${id}`, data);
        return res.data;
    } catch (err) {
        return rejectWithValue(err.response?.data?.message || err.message);
    }
});

// Delete a report
export const deleteReport = createAsyncThunk('reports/deleteReport', async (id, { rejectWithValue }) => {
    try {
        await api.delete(`/reports/${id}`);
        return id;
    } catch (err) {
        return rejectWithValue(err.response?.data?.message || err.message);
    }
});

const reportsSlice = createSlice({
    name: 'reports',
    initialState,
    reducers: {
        clearReportStatus: (state) => {
            state.error = null;
            state.successMessage = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Fetch reports
            .addCase(fetchReports.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchReports.fulfilled, (state, action) => {
                state.loading = false;
                state.reports = action.payload;
            })
            .addCase(fetchReports.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Add report
            .addCase(addReport.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.successMessage = null;
            })
            .addCase(addReport.fulfilled, (state, action) => {
                state.loading = false;
                state.reports.unshift(action.payload); // Add new report to top
                state.successMessage = "Report submitted successfully";
            })
            .addCase(addReport.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Update report
            .addCase(updateReport.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.successMessage = null;
            })
            .addCase(updateReport.fulfilled, (state, action) => {
                state.loading = false;
                const index = state.reports.findIndex(r => r._id === action.payload._id);
                if (index !== -1) {
                    state.reports[index] = action.payload;
                }
                state.successMessage = "Report updated successfully";
            })
            .addCase(updateReport.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Delete report
            .addCase(deleteReport.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.successMessage = null;
            })
            .addCase(deleteReport.fulfilled, (state, action) => {
                state.loading = false;
                state.reports = state.reports.filter(r => r._id !== action.payload);
                state.successMessage = "Report deleted successfully";
            })
            .addCase(deleteReport.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export const { clearReportStatus } = reportsSlice.actions;
export default reportsSlice.reducer;
