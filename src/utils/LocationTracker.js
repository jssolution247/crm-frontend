/**
 * Enhanced Location Tracker - Similar to Uber/Rapido tracking
 * Provides high-accuracy GPS tracking with permission handling
 */

class LocationTracker {
  constructor(options = {}) {
    this.options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
      distanceFilter: 10, // Minimum distance in meters to trigger update
      updateInterval: 5000, // Update interval in milliseconds
      ...options
    };
    
    this.watchId = null;
    this.lastPosition = null;
    this.isTracking = false;
    this.permissionGranted = false;
    this.callbacks = {
      onLocationUpdate: null,
      onError: null,
      onPermissionChange: null,
      onAccuracyChange: null
    };
    
    this.accuracyLevels = {
      HIGH: { threshold: 10, label: 'High Accuracy', color: 'green' },
      MEDIUM: { threshold: 50, label: 'Medium Accuracy', color: 'orange' },
      LOW: { threshold: 100, label: 'Low Accuracy', color: 'red' },
      POOR: { threshold: Infinity, label: 'Poor Signal', color: 'gray' }
    };
  }

  /**
   * Request location permissions with detailed handling
   */
  async requestPermissions() {
    try {
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      // Check current permission status
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        
        if (permission.state === 'granted') {
          this.permissionGranted = true;
          this.callbacks.onPermissionChange?.('granted');
          return { success: true, message: 'Location permission already granted' };
        }
        
        if (permission.state === 'denied') {
          throw new Error('Location permission denied. Please enable location access in browser settings.');
        }
      }

      // Request permission by attempting to get current position
      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            this.permissionGranted = true;
            this.callbacks.onPermissionChange?.('granted');
            resolve({ 
              success: true, 
              message: 'Location permission granted',
              position: this.formatPosition(position)
            });
          },
          (error) => {
            this.permissionGranted = false;
            this.callbacks.onPermissionChange?.('denied');
            reject(this.handleGeolocationError(error));
          },
          { 
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        );
      });
    } catch (error) {
      this.callbacks.onError?.(error);
      throw error;
    }
  }

  /**
   * Start high-accuracy location tracking
   */
  async startTracking() {
    if (this.isTracking) {
      return { success: false, message: 'Already tracking' };
    }

    try {
      if (!this.permissionGranted) {
        await this.requestPermissions();
      }

      this.isTracking = true;
      
      this.watchId = navigator.geolocation.watchPosition(
        (position) => this.handleLocationUpdate(position),
        (error) => this.handleLocationError(error),
        {
          enableHighAccuracy: this.options.enableHighAccuracy,
          timeout: this.options.timeout,
          maximumAge: this.options.maximumAge
        }
      );

      return { success: true, message: 'Location tracking started' };
    } catch (error) {
      this.isTracking = false;
      throw error;
    }
  }

  /**
   * Stop location tracking
   */
  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    return { success: true, message: 'Location tracking stopped' };
  }

  /**
   * Handle location updates with filtering and accuracy checking
   */
  handleLocationUpdate(position) {
    const formattedPosition = this.formatPosition(position);
    
    // Check if we should update based on distance filter
    if (this.lastPosition && this.options.distanceFilter > 0) {
      const distance = this.calculateDistance(
        this.lastPosition.latitude,
        this.lastPosition.longitude,
        formattedPosition.latitude,
        formattedPosition.longitude
      );
      
      if (distance < this.options.distanceFilter) {
        return; // Skip update if movement is too small
      }
    }

    // Determine accuracy level
    const accuracyLevel = this.getAccuracyLevel(formattedPosition.accuracy);
    formattedPosition.accuracyLevel = accuracyLevel;

    this.lastPosition = formattedPosition;
    this.callbacks.onLocationUpdate?.(formattedPosition);
    this.callbacks.onAccuracyChange?.(accuracyLevel);
  }

  /**
   * Handle location errors
   */
  handleLocationError(error) {
    const formattedError = this.handleGeolocationError(error);
    this.callbacks.onError?.(formattedError);
  }

  /**
   * Format position object with additional metadata
   */
  formatPosition(position) {
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      altitudeAccuracy: position.coords.altitudeAccuracy,
      heading: position.coords.heading,
      speed: position.coords.speed,
      timestamp: position.timestamp,
      formattedTime: new Date(position.timestamp).toLocaleString()
    };
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  }

  /**
   * Determine accuracy level based on accuracy value
   */
  getAccuracyLevel(accuracy) {
    for (const [level, config] of Object.entries(this.accuracyLevels)) {
      if (accuracy <= config.threshold) {
        return { level, ...config, accuracy };
      }
    }
    return { level: 'POOR', ...this.accuracyLevels.POOR, accuracy };
  }

  /**
   * Handle geolocation errors with detailed messages
   */
  handleGeolocationError(error) {
    const errorMessages = {
      1: 'Location access denied. Please enable location permissions.',
      2: 'Location unavailable. Please check your GPS/network connection.',
      3: 'Location request timed out. Please try again.',
    };

    return {
      code: error.code,
      message: errorMessages[error.code] || 'Unknown location error',
      originalMessage: error.message
    };
  }

  /**
   * Set callback functions
   */
  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Get current tracking status
   */
  getStatus() {
    return {
      isTracking: this.isTracking,
      permissionGranted: this.permissionGranted,
      lastPosition: this.lastPosition,
      watchId: this.watchId
    };
  }

  /**
   * Get current position once (not continuous tracking)
   */
  async getCurrentPosition() {
    if (!this.permissionGranted) {
      await this.requestPermissions();
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => resolve(this.formatPosition(position)),
        (error) => reject(this.handleGeolocationError(error)),
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 5000
        }
      );
    });
  }
}

export default LocationTracker;
