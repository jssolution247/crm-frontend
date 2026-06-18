import React, { useState } from 'react';
import { Modal, Button, Alert } from 'react-bootstrap';

const LocationPermissionModal = ({ show, onHide, onPermissionGranted, onPermissionDenied }) => {
  const [permissionStatus, setPermissionStatus] = useState('');
  const [isRequesting, setIsRequesting] = useState(false);

  const requestPermission = async () => {
    setIsRequesting(true);
    setPermissionStatus('');

    try {
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      // Request permission by getting current position
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setPermissionStatus('success');
          setIsRequesting(false);
          onPermissionGranted?.(position);
          setTimeout(() => onHide(), 1500);
        },
        (error) => {
          let errorMessage = 'Permission denied';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Please enable location in browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable. Please check your GPS/network.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out. Please try again.';
              break;
          }
          setPermissionStatus('error');
          setIsRequesting(false);
          onPermissionDenied?.(errorMessage);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } catch (error) {
      setPermissionStatus('error');
      setIsRequesting(false);
      onPermissionDenied?.(error.message);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="fas fa-map-marker-alt me-2"></i>
          Location Permission Required
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="text-center mb-3">
          <div className="location-icon mb-3">
            <i className="fas fa-location-arrow" style={{ fontSize: '3rem', color: '#007bff' }}></i>
          </div>
          <h5>Enable High-Accuracy Location Tracking</h5>
          <p className="text-muted">
            To provide accurate live tracking similar to Uber/Rapido, we need access to your device's location.
          </p>
        </div>

        <div className="features-list mb-3">
          <div className="d-flex align-items-center mb-2">
            <i className="fas fa-check-circle text-success me-2"></i>
            <span>Real-time location updates</span>
          </div>
          <div className="d-flex align-items-center mb-2">
            <i className="fas fa-check-circle text-success me-2"></i>
            <span>High-accuracy GPS tracking</span>
          </div>
          <div className="d-flex align-items-center mb-2">
            <i className="fas fa-check-circle text-success me-2"></i>
            <span>Route history and analytics</span>
          </div>
          <div className="d-flex align-items-center mb-2">
            <i className="fas fa-check-circle text-success me-2"></i>
            <span>Background location updates</span>
          </div>
        </div>

        {permissionStatus === 'success' && (
          <Alert variant="success" className="text-center">
            <i className="fas fa-check-circle me-2"></i>
            Location permission granted successfully!
          </Alert>
        )}

        {permissionStatus === 'error' && (
          <Alert variant="danger">
            <i className="fas fa-exclamation-triangle me-2"></i>
            Permission denied. Please enable location access in your browser settings and try again.
          </Alert>
        )}

        <div className="privacy-note mt-3 p-3 bg-light rounded">
          <h6><i className="fas fa-shield-alt me-2"></i>Privacy & Security</h6>
          <small className="text-muted">
            • Your location is only shared during active work hours<br/>
            • Data is encrypted and securely transmitted<br/>
            • You can disable tracking anytime<br/>
            • Location history is automatically cleaned after 30 days
          </small>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={isRequesting}>
          Cancel
        </Button>
        <Button 
          variant="primary" 
          onClick={requestPermission}
          disabled={isRequesting}
        >
          {isRequesting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Requesting Permission...
            </>
          ) : (
            <>
              <i className="fas fa-location-arrow me-2"></i>
              Enable Location Tracking
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default LocationPermissionModal;
