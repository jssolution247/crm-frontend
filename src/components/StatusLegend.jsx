import React from 'react';

const StatusLegend = () => {
    const statuses = [
        { label: 'Present', code: 'P', className: 'bg-success', icon: 'fa-check-circle' },
        { label: 'Absent', code: 'A', className: 'bg-danger', icon: 'fa-times-circle' },
        { label: 'Leave', code: 'L', className: 'bg-warning text-dark', icon: 'fa-umbrella-beach' },
        { label: 'Permission', code: 'PR', className: 'bg-primary', icon: 'fa-user-clock' },
        { label: 'Sunday', code: 'S', className: 'bg-secondary', icon: 'fa-calendar-day' },
    ];

    return (
        <div className="card border-0 shadow-sm mb-3">
            <div className="card-body py-2">
                <div className="d-flex align-items-center flex-wrap gap-3">
                    <span className="text-muted small fw-semibold me-2">
                        <i className="fas fa-info-circle me-1"></i>
                        Legend:
                    </span>
                    {statuses.map((status) => (
                        <div key={status.code} className="d-flex align-items-center gap-2">
                            <span
                                className={`badge ${status.className}`}
                                style={{
                                    fontSize: '0.75rem',
                                    minWidth: 28,
                                    height: 22,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                {status.code}
                            </span>
                            <span className="small text-secondary">{status.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default StatusLegend;
