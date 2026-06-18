import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import DownloadSwitch from '../common/DownloadSwitch';

const RevenueReportModal = ({ show, onHide }) => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    if (show) {
      fetchReports();
    }
  }, [show]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await api.get('/appointments/revenue/reports');
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = async (month, year) => {
    setDownloading(`${month}-${year}`);
    try {
      const response = await api.get(`/appointments/revenue/report/${month}/${year}/download`, {
        responseType: 'blob'
      });
      
      // Create a blob URL and trigger download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const monthName = new Date(0, month - 1).toLocaleString('default', { month: 'long' });
      link.setAttribute('download', `revenue_report_${monthName}_${year}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading report:', error);
      alert('Failed to download report');
    } finally {
      setDownloading(null);
    }
  };

  const generateCurrentMonthReport = async () => {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      
      const response = await api.post('/appointments/revenue/report', {
        month: currentMonth,
        year: currentYear
      });
      
      if (response.data.success) {
        // Refresh the reports list
        fetchReports();
        alert('Report generated successfully!');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    }
  };

  if (!show) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Monthly Revenue Reports</h5>
            <button type="button" className="btn-close" onClick={onHide}></button>
          </div>
          <div className="modal-body">
            <div className="d-flex justify-content-between mb-3">
              <button className="btn btn-primary" onClick={generateCurrentMonthReport}>
                Generate Current Month Report
              </button>
            </div>
            
            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border" role="status"></div>
                <p>Loading reports...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-4">
                <p>No revenue reports found.</p>
                <button className="btn btn-primary" onClick={generateCurrentMonthReport}>
                  Generate First Report
                </button>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped">
                  <thead>
                    <tr>
                      <th>Month/Year</th>
                      <th>Contracts</th>
                      <th>Total Revenue</th>
                      <th>Net Sales</th>
                      <th>Pending Amounts</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => {
                      const monthName = new Date(0, report.month - 1).toLocaleString('default', { month: 'long' });
                      return (
                        <tr key={`${report.month}-${report.year}`}>
                          <td>{monthName} {report.year}</td>
                          <td>{report.totalContracts}</td>
                          <td>₹{Number(report.totalRevenue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td>₹{Number(report.netSales).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td>₹{Number(report.pendingAmounts).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td>
                            <DownloadSwitch
                              onClick={() => downloadReport(report.month, report.year)}
                              loading={downloading === `${report.month}-${report.year}`}
                              startLabel="Download"
                              endLabel="Open"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onHide}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueReportModal;