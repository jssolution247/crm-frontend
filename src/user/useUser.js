import { useSelector, useDispatch } from 'react-redux';
import {
  loginUser,
  logoutUser,
  fetchAllUsers,
  addUser,
  updateUser,
  deleteUser
} from '../store/usersSlice';
import socketService from '../services/socketService';
import { useCallback } from 'react';

const useUser = () => {
  const dispatch = useDispatch();
  const { users, currentUser, loading, error, loginError, socketConnected } = useSelector((state) => state.users);

  // Compatibility wrappers

  const login = useCallback(async (username, password) => {
    const resultAction = await dispatch(loginUser({ username, password }));
    if (loginUser.fulfilled.match(resultAction)) {
      return { success: true };
    } else {
      return { success: false, error: resultAction.payload || "Login failed" };
    }
  }, [dispatch]);

  const logout = useCallback(() => {
    dispatch(logoutUser());
  }, [dispatch]);

  const refreshUsers = useCallback(() => {
    dispatch(fetchAllUsers());
  }, [dispatch]);

  const handleAddUser = useCallback(async (user) => {
    const result = await dispatch(addUser(user));
    if (addUser.fulfilled.match(result)) {
      alert("User added successfully");
    } else {
      const errorMsg = typeof result.payload === 'object'
        ? (result.payload?.message || result.payload?.error || JSON.stringify(result.payload))
        : result.payload;
      alert("Error adding user: " + errorMsg);
    }
  }, [dispatch]);

  const handleUpdateUser = useCallback(async (id, data) => {
    const result = await dispatch(updateUser({ id, data }));
    if (updateUser.fulfilled.match(result)) {
      alert("User updated successfully");
    } else {
      const errorMsg = typeof result.payload === 'object'
        ? (result.payload?.message || result.payload?.error || JSON.stringify(result.payload))
        : result.payload;
      alert("Error updating user: " + errorMsg);
    }
  }, [dispatch]);

  const handleDeleteUser = useCallback(async (id) => {
    const result = await dispatch(deleteUser(id));
    if (deleteUser.fulfilled.match(result)) {
      alert("User deleted successfully");
    } else {
      const errorMsg = typeof result.payload === 'object'
        ? (result.payload?.message || result.payload?.error || JSON.stringify(result.payload))
        : result.payload;
      alert("Error deleting user: " + errorMsg);
    }
  }, [dispatch]);

  return {
    users,
    currentUser,
    loading,
    error: error || loginError,
    login,
    logout,
    refreshUsers,
    addUser: handleAddUser,
    updateUser: handleUpdateUser,
    deleteUser: handleDeleteUser,
    socket: socketService.socket,
    isConnected: socketConnected
  };
};

export default useUser;