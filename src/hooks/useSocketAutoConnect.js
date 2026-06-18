
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import socketService from '../services/socketService';
import { updateUserStatus, updateUserLocation, fetchAllUsers, setSocketConnected } from '../store/usersSlice';

const useSocketAutoConnect = () => {
    const { currentUser } = useSelector((state) => state.users);
    const dispatch = useDispatch();

    useEffect(() => {
        // Connect if we have a user
        if (currentUser?.id) {
            console.log('🔌 Requesting socket initialization for user:', currentUser.id);

            // Define handlers
            const handleUserStatusChange = (data) => {
                dispatch(updateUserStatus({ userId: data.userId, status: data.status }));
            };

            const handleBdmLocationChange = (data) => {
                dispatch(updateUserLocation({ userId: data.userId }));
            };

            // SocketService handles redundant initialization internally
            socketService.init(currentUser.id);
            socketService.joinUserRoom(currentUser.id);

            // Check if socket exists (it should after init)
            const socket = socketService.socket;
            if (socket) {
                // Update connection status initial state
                dispatch(setSocketConnected(socket.connected));

                // Connection event handlers
                const onConnect = () => dispatch(setSocketConnected(true));
                const onDisconnect = () => dispatch(setSocketConnected(false));

                socket.on('connect', onConnect);
                socket.on('disconnect', onDisconnect);
                socket.on("userStatusChanged", handleUserStatusChange);
                socket.on("bdmLocationChanged", handleBdmLocationChange);

                return () => {
                    socket.off('connect', onConnect);
                    socket.off('disconnect', onDisconnect);
                    socket.off("userStatusChanged", handleUserStatusChange);
                    socket.off("bdmLocationChanged", handleBdmLocationChange);
                };
            }
        } else {
            // Disconnect if no user
            if (socketService.socket && socketService.socket.connected) {
                console.log('🔌 Disconnecting socket (no user)');
                socketService.disconnect();
                dispatch(setSocketConnected(false));
            }
        }
    }, [currentUser?.id, dispatch]); // Only depend on currentUser.id

    // Heartbeat / Activity for online status
    useEffect(() => {
        if (currentUser?.id) {
            const interval = setInterval(() => {
                socketService.emitUserActivity(currentUser.id);
            }, 60000);
            return () => clearInterval(interval);
        }
    }, [currentUser?.id]);
};

export default useSocketAutoConnect;
