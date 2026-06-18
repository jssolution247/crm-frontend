import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { io } from 'socket.io-client';
import styled from 'styled-components';
import useUser from './user/useUser';
import api from './api/axios';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Map as MapIcon, Activity } from 'lucide-react';

// Fix Leaflet default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png',
});

// Dashboard styled wrappers
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #ffffff;

  @media (max-width: 768px) {
    padding: 8px;
  }
`;

const HeaderBar = styled.header`
  margin-bottom: 16px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 14px 16px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
  position: relative;
  z-index: 2000; /* Ensure header is above map (Leaflet uses 400-1000) */

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch !important;
    gap: 12px;
    padding: 12px;
    
    // Ensure children stack nicely
    & > div {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }

    // Adjust specific button groups if needed
    .d-flex.gap-2 {
      flex-wrap: wrap;
    }
  }
`;

const Title = styled.h1`
  font-size: 1.25rem;
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;

  @media (max-width: 768px) {
    font-size: 1.1rem;
    text-align: center;
  }
`;

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);

  @media (max-width: 768px) {
    padding: 10px;
    border-radius: 12px;
  }
`;

// Custom marker icons
const bdmIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40],
});

const currentUserIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png',
  iconSize: [45, 45],
  iconAnchor: [22, 45],
  popupAnchor: [0, -45],
});

// Enhanced LocationTracker Class
class LocationTracker {
  constructor(options = {}) {
    this.defaultOptions = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
      distanceFilter: 5,
      updateInterval: 3000,
      ...options
    };

    this.watchId = null;
    this.isTracking = false;
    this.callbacks = {};
    this.lastPosition = null;
    this.retryCount = 0;
    this.maxRetries = 3;
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks;
  }

  async startTracking() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      if (this.isTracking) {
        reject(new Error('Tracking is already active'));
        return;
      }

      navigator.permissions?.query({ name: 'geolocation' })
        .then(permissionStatus => {
          if (permissionStatus.state === 'denied') {
            reject(new Error('Location permission denied. Please enable location access in browser settings.'));
            return;
          }

          this.watchId = navigator.geolocation.watchPosition(
            (position) => this.handlePosition(position),
            (error) => this.handleError(error),
            this.defaultOptions
          );

          this.isTracking = true;
          this.retryCount = 0;
          resolve({ success: true, message: 'Location tracking started' });
        })
        .catch(() => {
          this.watchId = navigator.geolocation.watchPosition(
            (position) => this.handlePosition(position),
            (error) => this.handleError(error),
            this.defaultOptions
          );

          this.isTracking = true;
          this.retryCount = 0;
          resolve({ success: true, message: 'Location tracking started' });
        });
    });
  }

  handlePosition(position) {
    const enhancedPosition = this.enhancePositionData(position);
    this.lastPosition = enhancedPosition;
    this.retryCount = 0;

    if (this.callbacks.onLocationUpdate) {
      this.callbacks.onLocationUpdate(enhancedPosition);
    }
  }

  enhancePositionData(position) {
    const accuracy = position.coords.accuracy;
    let accuracyLevel = 'low';

    if (accuracy <= 10) accuracyLevel = 'high';
    else if (accuracy <= 50) accuracyLevel = 'medium';
    else if (accuracy <= 100) accuracyLevel = 'low';
    else accuracyLevel = 'very-low';

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: accuracy,
      accuracyLevel: accuracyLevel,
      altitude: position.coords.altitude,
      altitudeAccuracy: position.coords.altitudeAccuracy,
      heading: position.coords.heading,
      speed: position.coords.speed,
      timestamp: position.timestamp,
    };
  }

  handleError(error) {
    console.error('Location tracking error:', error);

    let errorMessage = 'Unknown location error';
    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = 'Location permission denied. Please enable location access.';
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = 'Location information unavailable.';
        break;
      case error.TIMEOUT:
        errorMessage = 'Location request timed out.';
        if (this.retryCount < this.maxRetries) {
          this.retryCount++;
          setTimeout(() => {
            if (this.isTracking) {
              this.stopTracking();
              this.startTracking();
            }
          }, 2000);
          return;
        }
        break;
    }

    if (this.callbacks.onError) {
      this.callbacks.onError(new Error(errorMessage));
    }
  }

  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;

    if (this.callbacks.onTrackingStopped) {
      this.callbacks.onTrackingStopped();
    }
  }

  getCurrentPosition() {
    return this.lastPosition;
  }

  isTrackingActive() {
    return this.isTracking;
  }
}

// Location Accuracy Indicator Component
const LocationAccuracyIndicator = ({ accuracy, level, isTracking }) => {
  const getAccuracyColor = () => {
    if (!accuracy) return 'secondary';
    if (accuracy <= 10) return 'success';
    if (accuracy <= 50) return 'warning';
    return 'danger';
  };

  const getAccuracyText = () => {
    if (!accuracy) return 'Unknown';
    if (accuracy <= 10) return 'High Precision';
    if (accuracy <= 50) return 'Good';
    if (accuracy <= 100) return 'Moderate';
    return 'Low';
  };

  return (
    <div className="accuracy-indicator">
      <div className="d-flex justify-content-between align-items-center">
        <span>Location Accuracy:</span>
        <div className="d-flex align-items-center gap-2">
          {isTracking ? (
            <>
              <span className={`badge bg-${getAccuracyColor()}`}>
                {accuracy ? `±${Math.round(accuracy)}m` : 'Calculating...'}
              </span>
              <small className="text-muted">{getAccuracyText()}</small>
            </>
          ) : (
            <span className="badge bg-secondary">Not Tracking</span>
          )}
        </div>
      </div>
      {isTracking && accuracy && (
        <div className="progress mt-2" style={{ height: '6px' }}>
          <div
            className={`progress-bar bg-${getAccuracyColor()}`}
            style={{
              width: `${Math.max(0, 100 - accuracy)}%`
            }}
          />
        </div>
      )}
    </div>
  );
};

// Location Permission Modal Component
const LocationPermissionModal = ({ show, onHide, onPermissionGranted, onPermissionDenied }) => {
  const [isRequesting, setIsRequesting] = useState(false);

  const handleRequestPermission = async () => {
    setIsRequesting(true);
    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported');
      }

      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });

      onPermissionGranted(position);
    } catch (error) {
      onPermissionDenied(error.message);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleManualEnable = () => {
    onPermissionDenied('Please enable location permissions in your browser settings and refresh the page.');
  };

  return (
    <div className={`modal fade ${show ? 'show' : ''}`} style={{ display: show ? 'block' : 'none' }}>
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">📍 Location Permission Required</h5>
            <button type="button" className="btn-close" onClick={onHide}></button>
          </div>
          <div className="modal-body">
            <p>To track BDM locations in real-time, we need access to your device's location.</p>
            <div className="alert alert-info">
              <strong>Why we need location access:</strong>
              <ul className="mb-0 mt-2">
                <li>Real-time location tracking</li>
                <li>Accurate distance calculations</li>
                <li>Route optimization</li>
                <li>Visit verification</li>
              </ul>
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={onHide}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={handleManualEnable}
            >
              Manual Enable
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleRequestPermission}
              disabled={isRequesting}
            >
              {isRequesting ? 'Requesting...' : 'Allow Location Access'}
            </button>
          </div>
        </div>
      </div>
      {show && <div className="modal-backdrop fade show"></div>}
    </div>
  );
};



// Main BDM List Component
const BDMList = () => {
  const { users, currentUser, socket, isConnected, refreshUsers } = useUser();
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef({});
  const locationTracker = useRef(null);

  const [bdms, setBdms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [appointmentStatus, setAppointmentStatus] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [newSessionId, setNewSessionId] = useState('');
  const [error, setError] = useState('');

  // New State for Improvements
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedBdmPath, setSelectedBdmPath] = useState(null); // Store selected BDM for path history
  const pathPolylineRef = useRef(null); // Ref for path history polyline
  const fetchedAddressesRef = useRef(false); // Ref for address fetching status
  const addressCache = useRef({}); // Ref for address cache

  // Enhanced tracking states
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState({
    isTracking: false,
    permissionGranted: false,
    accuracy: null,
    accuracyLevel: null,
    lastUpdate: null
  });
  const [locationHistory, setLocationHistory] = useState([]);
  const [routePolyline, setRoutePolyline] = useState(null);
  const [currentUserMarker, setCurrentUserMarker] = useState(null);



  // Fetch address from coordinates with throttling and headers
  const fetchAddress = async (lat, lng) => {
    // Check cache first
    const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    if (addressCache.current[cacheKey]) return addressCache.current[cacheKey];

    try {
      // Small delay to prevent burst requests
      await new Promise(resolve => setTimeout(resolve, 500));

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'CRM-App-Location-Tracker/1.0',
            'Accept-Language': 'en'
          }
        }
      );

      if (response.status === 429) {
        console.warn('Nominatim rate limit hit');
        return 'Rate limited - please wait';
      }

      const data = await response.json();
      const address = data.display_name || 'Address not found';

      // Cache the result
      addressCache.current[cacheKey] = address;
      return address;
    } catch (error) {
      console.error('Error fetching address:', error);
      return 'Error fetching address';
    }
  };

  // Fit bounds to all markers
  const fitAllMarkers = () => {
    if (!mapInstance.current || bdms.length === 0) return;
    const bounds = L.latLngBounds(bdms.map(b => [b.lat, b.lng]));
    if (bounds.isValid()) {
      mapInstance.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  // Handle Session Joining/Rooms
  useEffect(() => {
    if (!socket || !isConnected) return;

    if (sessionId) {
      console.log(`🔌 Joining tracking session room: ${sessionId}`);
      socket.emit('joinRoom', `session_${sessionId}`);
    }

    return () => {
      if (sessionId && socket) {
        console.log(`🔌 Leaving tracking session room: ${sessionId}`);
        socket.emit('leaveRoom', `session_${sessionId}`);
      }
    };
  }, [socket, isConnected, sessionId]);

  // Fetch and show path history
  const showPathHistory = async (bdm) => {
    if (selectedBdmPath === bdm.id) {
      // Toggle off
      if (pathPolylineRef.current) {
        mapInstance.current.removeLayer(pathPolylineRef.current);
        pathPolylineRef.current = null;
      }
      setSelectedBdmPath(null);
      return;
    }

    try {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      const response = await api.get(`/users/${bdm.id}/location-history?date=${formattedDate}`);
      const logs = response.data;
      console.log(`Path history for ${bdm.name} (${formattedDate}): ${logs.length} points found.`);

      if (logs.length === 0) {
        setAppointmentStatus(`No location history found for ${bdm.name} on this date.`);
        setTimeout(() => setAppointmentStatus(''), 3000);
        return;
      }

      // Remove old polyline
      if (pathPolylineRef.current) {
        mapInstance.current.removeLayer(pathPolylineRef.current);
      }

      const pathPoints = logs.map(log => [log.lat, log.lng]);

      pathPolylineRef.current = L.polyline(pathPoints, {
        color: '#FF5722', // Orange for path history
        weight: 4,
        dashArray: '10, 10',
        opacity: 0.8
      }).addTo(mapInstance.current);

      // Fit bounds to path
      mapInstance.current.fitBounds(pathPolylineRef.current.getBounds(), { padding: [50, 50] });
      setSelectedBdmPath(bdm.id);
      setAppointmentStatus(`Showing path history for ${bdm.name}`);
      setTimeout(() => setAppointmentStatus(''), 3000);

    } catch (err) {
      console.error("Failed to fetch path history", err);
      setError("Failed to fetch path history");
    }
  };

  // Create tracking session
  const createSession = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      setNewSessionId(data.sessionId);
      setSessionId(data.sessionId);
      setError('');
    } catch (error) {
      setError('Failed to create session');
    }
  };

  // Initialize map
  const initMap = useCallback(() => {
    if (!mapRef.current || mapInstance.current) return;

    mapInstance.current = L.map(mapRef.current).setView([13.0827, 80.2707], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(mapInstance.current);

    // Add scale control
    L.control.scale().addTo(mapInstance.current);

    // Ensure proper sizing after initial render
    setTimeout(() => {
      if (mapInstance.current) {
        mapInstance.current.invalidateSize();
      }
    }, 0);
  }, []);

  // Ensure the map initializes on mount so markers can be added later
  useEffect(() => {
    initMap();
    // Once the map is ready, hide the loader if it was only for map init
    setLoading(false);

    // Cleanup map on unmount
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        mapRef.current = null;
      }
    };
  }, [initMap]);



  // Update BDM markers on map
  const updateBDMMarker = useCallback((bdmId, bdmData) => {
    if (!mapInstance.current) return;

    const bdm = bdms.find(b => b.id === bdmId) || bdmData;
    if (!bdm) return;

    // Create or update marker
    if (!markersRef.current[bdmId]) {
      markersRef.current[bdmId] = L.marker([bdmData.lat, bdmData.lng], {
        icon: bdmId === currentUser?.id ? currentUserIcon : bdmIcon
      }).addTo(mapInstance.current);
    } else {
      markersRef.current[bdmId].setLatLng([bdmData.lat, bdmData.lng]);
    }

    // Update popup content
    const popupContent = `
      <div style="text-align: center; min-width: 200px;">
        <strong>${bdm.name}</strong>
        ${bdmId === currentUser?.id ? ' <span class="badge bg-primary">You</span>' : ''}
        <br/>
        📍 ${bdmData.address || bdm.address || 'Fetching address...'}<br/>
        ${bdmData.accuracy ? `🎯 Accuracy: ±${Math.round(bdmData.accuracy)}m<br/>` : ''}
        ${bdmData.speed ? `🚗 Speed: ${Math.round(bdmData.speed * 3.6)} km/h<br/>` : ''}
        ${bdmData.heading ? `🧭 Heading: ${Math.round(bdmData.heading)}°<br/>` : ''}
        ✅ Met: ${bdm.met || 0}<br/>
        ❌ Not Met: ${bdm.notMet || 0}<br/>
        📞 ${bdm.phone || 'N/A'}<br/>
        🚀 Status: <b>${bdm.status || 'Active'}</b><br/>
        <small>🕒 ${bdmData.timestamp ? new Date(bdmData.timestamp).toLocaleTimeString() : new Date().toLocaleTimeString()}</small>
      </div>
    `;

    markersRef.current[bdmId].bindPopup(popupContent);
  }, [bdms, currentUser]);

  // Handle location updates
  const handleLocationUpdate = useCallback((position) => {
    const locationData = {
      userId: currentUser.id,
      lat: position.latitude,
      lng: position.longitude,
      accuracy: position.accuracy,
      speed: position.speed,
      heading: position.heading,
      timestamp: position.timestamp,
      sessionId: sessionId
    };

    // Emit location update to server
    if (socket && isConnected) {
      if (sessionId) {
        socket.emit('joinAsTrackee', { sessionId, userId: currentUser.id, userData: { name: currentUser.fullName || currentUser.username } });
      }
      socket.emit('bdmLocationUpdate', locationData);
    }

    // Update local state
    setTrackingStatus(prev => ({
      ...prev,
      accuracy: position.accuracy,
      accuracyLevel: position.accuracyLevel,
      lastUpdate: position.timestamp
    }));

    // Add to location history
    setLocationHistory(prev => {
      const newHistory = [...prev, position];
      return newHistory.slice(-100);
    });

    // Update route on map
    updateRouteOnMap(position);

    // Update current user marker
    updateCurrentUserMarker(position);
  }, [socket, isConnected, currentUser, sessionId]);

  // Update route polyline on map
  const updateRouteOnMap = useCallback((position) => {
    if (!mapInstance.current) return;

    const newPoint = [position.latitude, position.longitude];

    if (routePolyline) {
      const currentLatLngs = routePolyline.getLatLngs();
      routePolyline.setLatLngs([...currentLatLngs, newPoint]);
    } else {
      const polyline = L.polyline([newPoint], {
        color: '#007bff',
        weight: 4,
        opacity: 0.7,
        lineJoin: 'round'
      }).addTo(mapInstance.current);
      setRoutePolyline(polyline);
    }
  }, [routePolyline]);

  // Update current user marker (Local high-freq updates)
  const updateCurrentUserMarker = useCallback((position) => {
    if (!mapInstance.current || !currentUser) return;

    const bdmId = currentUser.id || currentUser._id;
    const lat = position.latitude;
    const lng = position.longitude;

    // Use the shared markersRef to avoid duplicates
    if (!markersRef.current[bdmId]) {
      markersRef.current[bdmId] = L.marker([lat, lng], {
        icon: currentUserIcon,
        zIndexOffset: 1000
      }).addTo(mapInstance.current);
    } else {
      markersRef.current[bdmId].setLatLng([lat, lng]);
      markersRef.current[bdmId].setIcon(currentUserIcon);
      markersRef.current[bdmId].setZIndexOffset(1000);
    }

    const popupContent = `
      <div style="text-align: center;">
        <strong>Your Current Location</strong><br/>
        <span class="badge bg-primary">You</span><br/>
        📍 ${lat.toFixed(6)}, ${lng.toFixed(6)}<br/>
        🎯 Accuracy: ±${Math.round(position.accuracy)}m<br/>
        ${position.speed ? `🚗 Speed: ${Math.round(position.speed * 3.6)} km/h<br/>` : ''}
        <small>🕒 ${new Date(position.timestamp).toLocaleTimeString()}</small>
      </div>
    `;

    markersRef.current[bdmId].bindPopup(popupContent);
  }, [currentUser]);

  // Start location tracking
  const startLocationTracking = async () => {
    try {
      setError('');
      if (sessionId && socket && isConnected) {
        socket.emit('joinAsTrackee', { sessionId, userId: currentUser.id, userData: { name: currentUser.fullName || currentUser.username } });
      }
      const result = await locationTracker.current.startTracking();
      if (result.success) {
        setTrackingStatus(prev => ({ ...prev, isTracking: true }));
      }
    } catch (error) {
      if (error.message.includes('denied')) {
        setShowPermissionModal(true);
      } else {
        setError(error.message);
      }
    }
  };

  // Stop location tracking
  const stopLocationTracking = () => {
    if (locationTracker.current) {
      locationTracker.current.stopTracking();
      setTrackingStatus(prev => ({ ...prev, isTracking: false }));
    }
  };

  // Clear route from map
  const clearRoute = () => {
    if (routePolyline && mapInstance.current) {
      mapInstance.current.removeLayer(routePolyline);
      setRoutePolyline(null);
      setLocationHistory([]);
    }
  };

  // Handle WhatsApp appointment
  const handleAddAppointment = async (bdm) => {
    try {
      await api.post('/send-whatsapp', {
        phone: bdm.phone,
        message: `📅 Appointment scheduled with ${bdm.name}. Please be on time!`,
      });

      setAppointmentStatus('✅ WhatsApp message sent successfully!');
      setTimeout(() => setAppointmentStatus(''), 3000);
    } catch (error) {
      setAppointmentStatus('❌ Error occurred while sending WhatsApp message.');
    }
  };

  // Fetch BDM addresses once per user set
  useEffect(() => {
    // Wait for users to be available
    if (!users || users.length === 0) return;

    const getBdmStatus = (user) => {
      if (user.lastUpdate) {
        const lastUpdate = new Date(user.lastUpdate).getTime();
        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000;
        return (now - lastUpdate) <= fiveMinutes ? 'Active' : 'Inactive';
      }
      return user.loginStatus === 'active' ? 'Active' : 'Inactive';
    };

    const fetchAllAddresses = async () => {
      const bdmUsers = users
        .filter((user) => user.userGroup === 'bdm' || user.userGroup === 'BDM')
        .map((user) => ({
          id: user.id || user._id,
          name: user.fullName || user.username,
          lat: user.lat || 13.0827,
          lng: user.lng || 80.2707,
          met: user.met || 0,
          notMet: user.notMet || 0,
          status: getBdmStatus(user),
          phone: user.phone || 'N/A',
          address: '',
          lastUpdate: user.lastUpdate,
          rawLat: user.lat,
          rawLng: user.lng
        }));

      const updatedBdms = await Promise.all(
        bdmUsers.map(async (bdm) => {
          const cacheKey = `${bdm.lat.toFixed(5)},${bdm.lng.toFixed(5)}`;
          if (addressCache.current[cacheKey]) {
            return { ...bdm, address: addressCache.current[cacheKey] };
          }

          let address = 'Location unavailable';
          if (bdm.rawLat && bdm.rawLng) {
            address = await fetchAddress(bdm.lat, bdm.lng);
          }
          return { ...bdm, address };
        })
      );

      setBdms(updatedBdms);
      updatedBdms.forEach(bdm => updateBDMMarker(bdm.id, bdm));
      setLoading(false);
      fetchedAddressesRef.current = true;
    };

    fetchAllAddresses();
  }, [users, updateBDMMarker]);

  // Initial Fetch
  const hasFetched = useRef(false);
  useEffect(() => {
    if ((!users || users.length === 0) && refreshUsers && !hasFetched.current) {
      refreshUsers();
      hasFetched.current = true;
    }
  }, [refreshUsers, users]);

  // Ensure map resizes correctly when viewport changes
  useEffect(() => {
    const handleResize = () => {
      if (mapInstance.current) {
        setTimeout(() => mapInstance.current.invalidateSize(), 0);
      }
    };
    window.addEventListener('resize', handleResize);
    const t = setTimeout(handleResize, 300);
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(t);
    };
  }, []);

  // Initialize location tracker
  useEffect(() => {
    if (currentUser?.userGroup === 'bdm' || currentUser?.userGroup === 'BDM') {
      locationTracker.current = new LocationTracker({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
        distanceFilter: 10,
        updateInterval: 5000
      });

      locationTracker.current.setCallbacks({
        onLocationUpdate: handleLocationUpdate,
        onError: (error) => {
          console.error('Location tracking error:', error);
          setError(`Location Error: ${error.message}`);
          setTrackingStatus(prev => ({ ...prev, isTracking: false }));
        },
        onTrackingStopped: () => {
          setTrackingStatus(prev => ({ ...prev, isTracking: false }));
        }
      });

      navigator.permissions?.query({ name: 'geolocation' })
        .then(permissionStatus => {
          setTrackingStatus(prev => ({
            ...prev,
            permissionGranted: permissionStatus.state === 'granted'
          }));

          permissionStatus.onchange = () => {
            setTrackingStatus(prev => ({
              ...prev,
              permissionGranted: permissionStatus.state === 'granted'
            }));
          };
        });
    }

    return () => {
      if (locationTracker.current) {
        locationTracker.current.stopTracking();
      }
    };
  }, [currentUser, handleLocationUpdate]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleBDMLocationChanged = async (data) => {
      // If we are in a session, only show updates for that session
      if (sessionId && data.sessionId !== sessionId) return;

      // Update BDM in state
      setBdms(prev => prev.map(bdm =>
        bdm.id === data.userId
          ? {
            ...bdm,
            lat: data.lat,
            lng: data.lng,
            accuracy: data.accuracy,
            speed: data.speed,
            heading: data.heading,
            lastUpdate: data.timestamp
          }
          : bdm
      ));

      // Fetch address if needed
      const address = await fetchAddress(data.lat, data.lng);

      // Update marker on map
      updateBDMMarker(data.userId, { ...data, address });
    };

    socket.on('bdmLocationChanged', handleBDMLocationChanged);

    return () => {
      socket.off('bdmLocationChanged', handleBDMLocationChanged);
    };
  }, [socket, sessionId, updateBDMMarker]);

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>📍 BDM Live Tracking</Title>
          <div className="d-flex align-items-center gap-2 mt-1">
            <DatePicker
              selected={selectedDate}
              onChange={(date) => setSelectedDate(date)}
              className="form-control form-control-sm"
              dateFormat="yyyy-MM-dd"
            />
            <span className="text-muted small">Select date for history</span>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2" onClick={fitAllMarkers}>
            <MapIcon size={16} /> Fit Markers
          </button>

          <span className={`badge ${isConnected ? 'bg-success' : 'bg-danger'}`}>
            {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
          </span>
          {trackingStatus.isTracking && (
            <span className="badge bg-info">🔄 Live Tracking Active</span>
          )}
        </div>
      </HeaderBar>

      {/* BDM Tracking Controls */}
      {currentUser?.userGroup === 'bdm' && (
        <GlassPanel className="mb-4">
          <div className="mb-2">
            <h5 className="mb-0" style={{ color: '#0b1220' }}>
              <i className="fas fa-satellite-dish me-2"></i>
              Enhanced Location Tracking
            </h5>
          </div>
          <div>
            {/* Location Accuracy Indicator */}
            <div className="mb-3">
              <LocationAccuracyIndicator
                accuracy={trackingStatus.accuracy}
                level={trackingStatus.accuracyLevel}
                isTracking={trackingStatus.isTracking}
              />
            </div>

            {/* Tracking Controls */}
            <div className="row mb-3">
              <div className="col-md-4">
                {!trackingStatus.isTracking ? (
                  <button
                    className="btn btn-success w-100"
                    onClick={startLocationTracking}
                  >
                    <i className="fas fa-play me-2"></i>
                    Start Tracking
                  </button>
                ) : (
                  <button
                    className="btn btn-danger w-100"
                    onClick={stopLocationTracking}
                  >
                    <i className="fas fa-stop me-2"></i>
                    Stop Tracking
                  </button>
                )}
              </div>
              <div className="col-md-4">
                <button
                  className="btn btn-outline-secondary w-100"
                  onClick={clearRoute}
                  disabled={!routePolyline}
                >
                  <i className="fas fa-eraser me-2"></i>
                  Clear Route
                </button>
              </div>
              <div className="col-md-4">
                <button className="btn btn-primary w-100" onClick={createSession}>
                  <i className="fas fa-plus me-2"></i>
                  Create Session
                </button>
              </div>
            </div>

            {/* Session Management */}
            <div className="row">
              <div className="col-md-6">
                {newSessionId && (
                  <div className="alert alert-success">
                    <strong>Session Created!</strong><br />
                    <small>Session ID: <code>{newSessionId}</code></small>
                  </div>
                )}
              </div>
              <div className="col-md-6">
                <div className="input-group">
                  <span className="input-group-text">Session ID</span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter Session ID to join"
                    value={sessionId}
                    onChange={(e) => setSessionId(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Tracking Stats */}
            {trackingStatus.isTracking && (
              <div className="mt-3 p-3 bg-light rounded">
                <div className="row text-center">
                  <div className="col-3">
                    <strong>{locationHistory.length}</strong>
                    <br />
                    <small>Points Tracked</small>
                  </div>
                  <div className="col-3">
                    <strong>
                      {trackingStatus.lastUpdate ?
                        new Date(trackingStatus.lastUpdate).toLocaleTimeString() :
                        'N/A'
                      }
                    </strong>
                    <br />
                    <small>Last Update</small>
                  </div>
                  <div className="col-3">
                    <strong>
                      {trackingStatus.accuracy ?
                        `±${Math.round(trackingStatus.accuracy)}m` :
                        'N/A'
                      }
                    </strong>
                    <br />
                    <small>Accuracy</small>
                  </div>
                  <div className="col-3">
                    <strong>
                      {trackingStatus.speed ?
                        `${Math.round(trackingStatus.speed * 3.6)} km/h` :
                        '0 km/h'
                      }
                    </strong>
                    <br />
                    <small>Speed</small>
                  </div>
                </div>
              </div>
            )}
          </div>
        </GlassPanel>
      )}

      {/* Error and Status Messages */}
      {error && (
        <GlassPanel className="mb-3" style={{ color: '#0b1220' }}>
          <div className="alert alert-danger alert-dismissible fade show mb-0" role="alert">
            {error}
            <button type="button" className="btn-close" onClick={() => setError('')}></button>
          </div>
        </GlassPanel>
      )}

      {appointmentStatus && (
        <GlassPanel className="mb-3" style={{ color: '#0b1220' }}>
          <div className="alert alert-info alert-dismissible fade show mb-0" role="alert">
            {appointmentStatus}
            <button type="button" className="btn-close" onClick={() => setAppointmentStatus('')}></button>
          </div>
        </GlassPanel>
      )}

      {/* Main Map */}
      <GlassPanel className="mb-4" style={{ overflow: 'hidden' }}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="mb-0" style={{ color: '#0b1220' }}>
            <i className="fas fa-map me-2"></i>
            Live Tracking Map
          </h5>
        </div>
        <div style={{ height: '60vh', minHeight: '320px', width: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
          {loading && (
            <div className="d-flex justify-content-center align-items-center h-100 w-100" style={{ position: 'absolute', inset: 0, zIndex: 500 }}>
              <div className="text-center">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2" style={{ color: '#475569' }}>Loading map and BDM locations...</p>
              </div>
            </div>
          )}
          <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
        </div>
      </GlassPanel>

      {/* BDM Status List */}
      <GlassPanel>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="mb-0" style={{ color: '#0b1220' }}>
            <i className="fas fa-users me-2"></i>
            BDM Status List ({bdms.length} BDMs)
          </h5>
        </div>
        <div>
          <div className="row">
            {bdms.map((bdm, index) => (
              <div className="col-md-6 col-lg-4 mt-3" key={bdm.id}>
                <div className="card shadow-sm h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start">
                      <h5>{bdm.name}</h5>
                      <span className={`badge ${bdm.status === 'Active' ? 'bg-success' : 'bg-secondary'}`}>{bdm.status}</span>
                    </div>
                    <p className="mb-1">
                      <small>📍 {bdm.address || 'Loading address...'}</small>
                    </p>
                    {bdm.accuracy && (
                      <p className="mb-1">
                        🎯 Accuracy: <span className={`badge ${bdm.accuracy <= 10 ? 'bg-success' : bdm.accuracy <= 50 ? 'bg-warning' : 'bg-danger'}`}>
                          ±{Math.round(bdm.accuracy)}m
                        </span>
                      </p>
                    )}
                    {bdm.speed && (
                      <p className="mb-1">🚗 Speed: <strong>{Math.round(bdm.speed * 3.6)} km/h</strong></p>
                    )}
                    {bdm.lastUpdate && (
                      <p className="mb-1">
                        <small>🕒 Last Update: {new Date(bdm.lastUpdate).toLocaleTimeString()}</small>
                      </p>
                    )}
                    <div className="row text-center mt-2 mb-2">
                      <div className="col-6">
                        <span className="text-success"><strong>{bdm.met}</strong><br /><small>Met</small></span>
                      </div>
                      <div className="col-6">
                        <span className="text-danger"><strong>{bdm.notMet}</strong><br /><small>Not Met</small></span>
                      </div>
                    </div>
                    <p className="mb-1">📞 {bdm.phone}</p>
                    <p className="mb-3">
                      🚀 Status: <span className="badge bg-success">{bdm.status}</span>
                    </p>
                    <div className="d-flex gap-2 mt-3">
                      <button
                        className={`btn w-100 btn-sm ${selectedBdmPath === bdm.id ? 'btn-warning' : 'btn-outline-primary'}`}
                        onClick={() => showPathHistory(bdm)}
                      >
                        <Activity size={16} className="me-1" /> {selectedBdmPath === bdm.id ? 'Hide Path' : 'View Path'}
                      </button>
                      <button
                        className="btn btn-outline-success w-100 btn-sm"
                        onClick={() => handleAddAppointment(bdm)}
                      >
                        <i className="fab fa-whatsapp me-2"></i> WhatsApp
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassPanel>

      {/* Location Permission Modal */}
      <LocationPermissionModal
        show={showPermissionModal}
        onHide={() => setShowPermissionModal(false)}
        onPermissionGranted={(position) => {
          setTrackingStatus(prev => ({ ...prev, permissionGranted: true }));
          setShowPermissionModal(false);
          startLocationTracking();
        }}
        onPermissionDenied={(errorMessage) => {
          setError(errorMessage);
          setShowPermissionModal(false);
        }}
      />

      {/* Custom CSS */}
      <style>{`
        .accuracy-indicator .progress {
          background-color: #e9ecef;
        }
        .card {
          border: none;
          box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
        }
        .card-header {
          background-color: #f8f9fa;
          border-bottom: 1px solid #dee2e6;
        }

        .react-datepicker-popper {
          z-index: 9999 !important;
        }
      `}</style>
    </Page>
  );
};

export default BDMList;