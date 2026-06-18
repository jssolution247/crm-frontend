import React, { useState, useEffect } from 'react';

const LiveIndicator = ({ lastUpdated, isConnected = true }) => {
    const [timeAgo, setTimeAgo] = useState('');

    useEffect(() => {
        const updateTimeAgo = () => {
            if (!lastUpdated) {
                setTimeAgo('Never');
                return;
            }

            const seconds = Math.floor((new Date() - new Date(lastUpdated)) / 1000);

            if (seconds < 10) setTimeAgo('Just now');
            else if (seconds < 60) setTimeAgo(`${seconds}s ago`);
            else if (seconds < 3600) setTimeAgo(`${Math.floor(seconds / 60)}m ago`);
            else setTimeAgo(`${Math.floor(seconds / 3600)}h ago`);
        };

        updateTimeAgo();
        const interval = setInterval(updateTimeAgo, 1000);
        return () => clearInterval(interval);
    }, [lastUpdated]);

    return (
        <div className="d-flex align-items-center gap-2">
            {/* Live badge with pulsing animation */}
            {isConnected && (
                <div className="d-flex align-items-center gap-1">
                    <div
                        className="rounded-circle"
                        style={{
                            width: 8,
                            height: 8,
                            backgroundColor: '#22c55e',
                            animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                        }}
                    />
                    <span className="badge bg-success-subtle text-success small">LIVE</span>
                </div>
            )}

            {/* Last updated timestamp */}
            <span className="text-muted small">
                <i className="fas fa-clock me-1"></i>
                Updated {timeAgo}
            </span>

            <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
        </div>
    );
};

export default LiveIndicator;
