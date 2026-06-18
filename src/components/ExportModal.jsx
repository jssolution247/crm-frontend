import React, { useState } from 'react';

const ExportModal = ({ show, onClose, onExport, data }) => {
    const [exportConfig, setExportConfig] = useState({
        format: 'excel',
        dateRange: 'current',
        startDate: '',
        endDate: '',
        template: 'summary',
        includeColumns: {
            name: true,
            username: true,
            present: true,
            absent: true,
            leave: true,
            permission: true,
            totalDays: true
        }
    });

    const handleExport = () => {
        onExport(exportConfig);
        onClose();
    };

    if (!show) return null;

    return (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">
                            <i className="fas fa-file-export me-2"></i>
                            Export Attendance Report
                        </h5>
                        <button className="btn-close" onClick={onClose}></button>
                    </div>

                    <div className="modal-body">
                        {/* Format Selection */}
                        <div className="mb-4">
                            <label className="form-label fw-semibold">Export Format</label>
                            <div className="btn-group w-100" role="group">
                                {[
                                    { value: 'excel', icon: 'fa-file-excel', label: 'Excel', color: 'success' },
                                    { value: 'csv', icon: 'fa-file-csv', label: 'CSV', color: 'info' },
                                    { value: 'pdf', icon: 'fa-file-pdf', label: 'PDF', color: 'danger' }
                                ].map(format => (
                                    <button
                                        key={format.value}
                                        type="button"
                                        className={`btn btn-outline-${format.color} ${exportConfig.format === format.value ? 'active' : ''}`}
                                        onClick={() => setExportConfig({ ...exportConfig, format: format.value })}
                                    >
                                        <i className={`fas ${format.icon} me-2`}></i>
                                        {format.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Date Range */}
                        <div className="mb-4">
                            <label className="form-label fw-semibold">Date Range</label>
                            <select
                                className="form-select mb-2"
                                value={exportConfig.dateRange}
                                onChange={(e) => setExportConfig({ ...exportConfig, dateRange: e.target.value })}
                            >
                                <option value="current">Current Month</option>
                                <option value="last">Last Month</option>
                                <option value="quarter">Last Quarter</option>
                                <option value="year">This Year</option>
                                <option value="custom">Custom Range</option>
                            </select>

                            {exportConfig.dateRange === 'custom' && (
                                <div className="row g-2">
                                    <div className="col-6">
                                        <input
                                            type="date"
                                            className="form-control"
                                            value={exportConfig.startDate}
                                            onChange={(e) => setExportConfig({ ...exportConfig, startDate: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-6">
                                        <input
                                            type="date"
                                            className="form-control"
                                            value={exportConfig.endDate}
                                            onChange={(e) => setExportConfig({ ...exportConfig, endDate: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Template Selection */}
                        <div className="mb-4">
                            <label className="form-label fw-semibold">Report Template</label>
                            <select
                                className="form-select"
                                value={exportConfig.template}
                                onChange={(e) => setExportConfig({ ...exportConfig, template: e.target.value })}
                            >
                                <option value="summary">Summary Report</option>
                                <option value="detailed">Detailed Report (with times)</option>
                                <option value="payroll">Payroll Ready</option>
                                <option value="analytics">Analytics Report</option>
                            </select>
                        </div>

                        {/* Column Selection */}
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Include Columns</label>
                            <div className="row g-2">
                                {Object.keys(exportConfig.includeColumns).map(col => (
                                    <div key={col} className="col-6 col-md-4">
                                        <div className="form-check">
                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                id={`col-${col}`}
                                                checked={exportConfig.includeColumns[col]}
                                                onChange={(e) => setExportConfig({
                                                    ...exportConfig,
                                                    includeColumns: {
                                                        ...exportConfig.includeColumns,
                                                        [col]: e.target.checked
                                                    }
                                                })}
                                            />
                                            <label className="form-check-label text-capitalize" htmlFor={`col-${col}`}>
                                                {col.replace(/([A-Z])/g, ' $1').trim()}
                                            </label>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Preview Info */}
                        <div className="alert alert-info mb-0">
                            <i className="fas fa-info-circle me-2"></i>
                            <strong>{data?.length || 0}</strong> employees will be included in this report.
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button className="btn btn-primary" onClick={handleExport}>
                            <i className="fas fa-download me-2"></i>
                            Export Report
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExportModal;
