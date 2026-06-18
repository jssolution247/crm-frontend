import React from 'react';

const LocationAccuracyIndicator = ({ accuracy, level, isTracking }) => {
  const getIndicatorStyle = () => {
    if (!isTracking) {
      return { color: '#6c757d', backgroundColor: '#f8f9fa' };
    }

    const colors = {
      HIGH: { color: '#155724', backgroundColor: '#d4edda', border: '#c3e6cb' },
      MEDIUM: { color: '#856404', backgroundColor: '#fff3cd', border: '#ffeaa7' },
      LOW: { color: '#721c24', backgroundColor: '#f8d7da', border: '#f5c6cb' },
      POOR: { color: '#383d41', backgroundColor: '#e2e3e5', border: '#d6d8db' }
    };

    return colors[level?.level] || colors.POOR;
  };

  const getSignalBars = () => {
    if (!isTracking) return 0;
    
    switch (level?.level) {
      case 'HIGH': return 4;
      case 'MEDIUM': return 3;
      case 'LOW': return 2;
      case 'POOR': return 1;
      default: return 0;
    }
  };

  const style = getIndicatorStyle();
  const signalBars = getSignalBars();

  return (
    <div 
      className="d-flex align-items-center p-2 rounded-pill"
      style={{ 
        backgroundColor: style.backgroundColor,
        border: `1px solid ${style.border}`,
        fontSize: '0.875rem'
      }}
    >
      {/* Signal Strength Bars */}
      <div className="d-flex align-items-end me-2" style={{ height: '16px' }}>
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            style={{
              width: '3px',
              height: `${bar * 3 + 4}px`,
              backgroundColor: bar <= signalBars ? style.color : '#dee2e6',
              marginRight: '1px',
              borderRadius: '1px'
            }}
          />
        ))}
      </div>

      {/* Status Text */}
      <span style={{ color: style.color, fontWeight: '500' }}>
        {!isTracking ? (
          'Tracking Disabled'
        ) : (
          <>
            {level?.label} 
            {accuracy && (
              <span className="ms-1">
                (±{Math.round(accuracy)}m)
              </span>
            )}
          </>
        )}
      </span>

      {/* Status Icon */}
      <i 
        className={`ms-2 fas ${isTracking ? 'fa-satellite-dish' : 'fa-satellite-dish'}`}
        style={{ color: style.color }}
      />
    </div>
  );
};

export default LocationAccuracyIndicator;
