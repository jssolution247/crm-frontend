import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

// Helper to get initial user from storage
// Note: Tokens are now in httpOnly cookies, we only store user data for UI
const getInitialUser = () => {
  const userGroup = localStorage.getItem("userGroup");
  const username = localStorage.getItem("username");
  const id = localStorage.getItem("userId");
  const fullName = localStorage.getItem("fullName");
  const phone = localStorage.getItem("phone");
  const sipExtension = localStorage.getItem("sipExtension");
  const sipUsername = localStorage.getItem("sipUsername");
  const sipPassword = localStorage.getItem("sipPassword");

  if (userGroup && username && id && id !== "undefined") {
    return { userGroup, username, id, _id: id, fullName, phone, sipExtension, sipUsername, sipPassword };
  }
  return null;
};

// 🔹 Login User
export const loginUser = createAsyncThunk(
  "users/loginUser",
  async ({ username, password }, { rejectWithValue }) => {
    try {
      const response = await api.post("/auth/login", { username, password });
      const { refreshToken, user, token } = response.data;
      // Note: accessToken is now in both httpOnly cookie AND response body for mobile compatibility

      if (!user?._id) {
        throw new Error("Invalid user data from server");
      }

      // Persist user data to localStorage
      localStorage.setItem("token", token);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("userGroup", user.userGroup);
      localStorage.setItem("username", user.username);
      localStorage.setItem("userId", user._id);
      localStorage.setItem("fullName", user.fullName || user.username);
      localStorage.setItem("phone", user.phone || "");
      localStorage.setItem("sipExtension", user.sipExtension || "");
      localStorage.setItem("sipUsername", user.sipUsername || "");
      localStorage.setItem("sipPassword", user.sipPassword || "");

      return { ...user, id: user._id };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Login failed");
    }
  }
);

// 🔹 Logout User
export const logoutUser = createAsyncThunk(
  "users/logoutUser",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { users } = getState();
      const userId = users.currentUser?.id;

      // Call backend logout to clear httpOnly cookie
      await api.post("/auth/logout").catch(err => console.error("Cookie logout failed", err));

      if (userId) {
        // Also call user logout endpoint for attendance tracking
        await api.post("/users/logout", { userId }).catch(err => console.error("User logout API failed", err));
      }
    } catch (error) {
      console.error("Logout logic error", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("userGroup");
      localStorage.removeItem("username");
      localStorage.removeItem("userId");
      localStorage.removeItem("fullName");
      localStorage.removeItem("phone");
      localStorage.removeItem("sipExtension");
      localStorage.removeItem("sipUsername");
      localStorage.removeItem("sipPassword");
      // We return nothing, just clearing state is enough
    }
  }
);

// 🔹 Fetch All Users (Replaces UserContext fetchUsers)
export const fetchAllUsers = createAsyncThunk(
  "users/fetchAllUsers",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/users");
      // Normalize users
      const normalizedUsers = response.data
        .filter(user => !user.deleted)
        .map((user) => ({
          ...user,
          id: user._id,
          name: user.name || '',
          designation: user.designation || '',
          sipExtension: user.sipExtension || '',
          sipUsername: user.sipUsername || '',
          sipPassword: user.sipPassword || '',
          loginTime: user.loginTime ?? null,
          logoutTime: user.logoutTime ?? null,
          lastUpdate: user.lastUpdate ?? null,
        }));
      return normalizedUsers;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Fetch BDM + Admin users
export const fetchBdmUsers = createAsyncThunk(
  "users/fetchBdmUsers",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/users");
      const filteredUsers = response.data.filter(
        (user) => user.userGroup === "bdm" || user.userGroup === "admin"
      );
      return filteredUsers;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Fetch Tech users
export const fetchTechUsers = createAsyncThunk(
  "users/fetchTechUsers",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/users");
      const techUsers = response.data.filter(
        (user) => user.userGroup === "tech-team"
      );
      return techUsers;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Fetch Admin status
export const fetchAdminStatus = createAsyncThunk(
  "users/fetchAdminStatus",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/admin-status");
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Update User Status (from Socket)
export const updateUserStatus = createAsyncThunk(
  "users/updateUserStatus",
  async ({ userId, status }, { dispatch, getState }) => {
    return { userId, status };
  }
);

// 🔹 Update User Location (from Socket)
export const updateUserLocation = createAsyncThunk(
  "users/updateUserLocation",
  async ({ userId }, { dispatch }) => {
    return { userId, lastUpdate: new Date().toISOString() };
  }
);


// 🔹 Add User
export const addUser = createAsyncThunk(
  "users/addUser",
  async (userData, { dispatch, rejectWithValue }) => {
    try {
      await api.post('/users/register', userData);
      dispatch(fetchAllUsers());
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Update User
export const updateUser = createAsyncThunk(
  "users/updateUser",
  async ({ id, data }, { dispatch, getState, rejectWithValue }) => {
    try {
      const response = await api.put(`/users/${id}`, data);
      const updatedUser = response.data;

      // Update global list
      dispatch(fetchAllUsers());

      // If the user being updated is the CURRENT user, update their active session
      const { currentUser } = getState().users;
      if (currentUser && currentUser.id === id) {
        const newSessionData = {
          ...currentUser,
          ...updatedUser,
          name: updatedUser.name || currentUser.name,
          sipExtension: updatedUser.sipExtension || '',
          sipUsername: updatedUser.sipUsername || '',
          sipPassword: updatedUser.sipPassword || '',
        };

        // Update local storage
        localStorage.setItem("userGroup", newSessionData.userGroup || "");
        localStorage.setItem("username", newSessionData.username || "");
        localStorage.setItem("fullName", newSessionData.name || newSessionData.username || "");
        localStorage.setItem("phone", newSessionData.phone || "");
        localStorage.setItem("sipExtension", newSessionData.sipExtension);
        localStorage.setItem("sipUsername", newSessionData.sipUsername);
        localStorage.setItem("sipPassword", newSessionData.sipPassword);

        return { isCurrentUserUpdate: true, user: newSessionData };
      }

      return { isCurrentUserUpdate: false, user: updatedUser };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// 🔹 Delete User
export const deleteUser = createAsyncThunk(
  "users/deleteUser",
  async (id, { dispatch, rejectWithValue }) => {
    try {
      await api.delete(`/users/${id}`);
      dispatch(fetchAllUsers());
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const usersSlice = createSlice({
  name: "users",
  initialState: {
    currentUser: getInitialUser(),
    users: [], // List of all users (was in UserContext)
    bdmUsers: [],
    techUsers: [],
    adminStatus: null,
    socketConnected: false,
    loading: false,
    error: null,
    loginError: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.loginError = null;
    },
    setSocketConnected: (state, action) => {
      state.socketConnected = action.payload;
    },
    // Simple sync actions if needed
    clearCurrentUser: (state) => {
      state.currentUser = null;
      localStorage.clear();
    }
  },
  extraReducers: (builder) => {
    builder
      // 🔐 Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.loginError = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.loginError = action.payload;
      })

      // 🚪 Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.currentUser = null;
        state.users = [];
      })

      // ✏️ Update Current User Profile Live
      .addCase(updateUser.fulfilled, (state, action) => {
        if (action.payload.isCurrentUserUpdate) {
          state.currentUser = action.payload.user;
        }
      })

      // 👥 All Users
      .addCase(fetchAllUsers.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload;
      })
      .addCase(fetchAllUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // 🔸 BDM Users
      .addCase(fetchBdmUsers.fulfilled, (state, action) => {
        state.bdmUsers = action.payload;
      })

      // 🔸 Tech Users
      .addCase(fetchTechUsers.fulfilled, (state, action) => {
        state.techUsers = action.payload;
      })

      // 🔸 Admin Status
      .addCase(fetchAdminStatus.fulfilled, (state, action) => {
        state.adminStatus = action.payload;
      })

      // 🔄 Socket Updates
      .addCase(updateUserStatus.fulfilled, (state, action) => {
        const { userId, status } = action.payload;
        state.users = state.users.map(u =>
          u.id === userId ? { ...u, loginStatus: status } : u
        );
      })
      .addCase(updateUserLocation.fulfilled, (state, action) => {
        const { userId, lastUpdate } = action.payload;
        state.users = state.users.map(u =>
          u.id === userId ? { ...u, lastUpdate } : u
        );
      });
  },
});

export const { clearError, clearCurrentUser, setSocketConnected } = usersSlice.actions;
export default usersSlice.reducer;
