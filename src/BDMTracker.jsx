import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import useUser from './user/useUser';

// Lightweight background tracker that runs on the BDM dashboard
// and streams real GPS location to the backend via Socket.IO.

const BDMTracker = () => {
  const { currentUser } = useUser();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  // Set up socket connection
  useEffect(() => {
    if (!currentUser || currentUser.userGroup !== 'bdm') return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
      upgrade: true,
      forceNew: true,
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', () => {
      setIsConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser]);

  // Start geolocation tracking for BDM
  useEffect(() => {
    if (!currentUser || currentUser.userGroup !== 'bdm') return;
    if (!('geolocation' in navigator)) return;

    const options = {
      enableHighAccuracy: true,
      // Give the device more time to get a GPS or network fix
      timeout: 30000,
      // Allow using a location up to 10 seconds old to avoid timeouts
      maximumAge: 10000,
    };

    let watchId = null;

    // First, try a one-time position fetch to trigger permission prompt
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const payload = {
          userId: currentUser.id,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
          timestamp: position.timestamp,
        };

        if (socketRef.current && isConnected) {
          socketRef.current.emit('bdmLocationUpdate', payload);
        }

        // After first fix, start continuous tracking
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const livePayload = {
              userId: currentUser.id,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              speed: pos.coords.speed,
              heading: pos.coords.heading,
              timestamp: pos.timestamp,
            };

            if (socketRef.current && isConnected) {
              socketRef.current.emit('bdmLocationUpdate', livePayload);
            }
          },
          (err) => {
            console.error('BDMTracker watchPosition error:', err);
          },
          options
        );
      },
      (error) => {
        console.error('BDMTracker getCurrentPosition error:', error);
      },
      options
    );

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [currentUser, isConnected]);

  // This component runs in the background; no UI needed.
  return null;
};

export default BDMTracker;
