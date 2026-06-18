import React, { useState, useEffect, useRef, useCallback } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { Button, Modal, Table, ButtonGroup } from "react-bootstrap";
import styled from "styled-components";
import LeadForm from "./LeadForm";
import api from '../api/axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { LeadFormPDFDesign } from './LeadForm';
import DownloadSwitch from '../components/common/DownloadSwitch';
import toast from 'react-hot-toast';
import ConfirmationModal from '../components/common/ConfirmationModal';
import useBulkSelection from '../hooks/useBulkSelection';
import BulkActionBar from '../components/common/BulkActionBar';
import { Form } from 'react-bootstrap';

// Styled components matching dashboard design
const Page = styled.div`
  min-height: 100vh;
  padding: 12px;
  background: #ffffff;
`;

const HeaderBar = styled.header`
  margin-bottom: 16px;
  border: 1px solid rgba(163,230,53,0.25);
  background: linear-gradient(135deg, rgba(236,252,203,0.9), rgba(217,249,157,0.8));
  backdrop-filter: saturate(160%) blur(8px);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 8px 24px rgba(132,204,22,0.25);
`;

const Title = styled.h1`
  font-size: 1.5rem;
  margin: 0;
  font-weight: 800;
  letter-spacing: 0.2px;
  background: linear-gradient(90deg, #84cc16, #22c55e, #a3e635);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const GlassPanel = styled.div`
  border: 1px solid rgba(163,230,53,0.25);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px) saturate(140%);
  border-radius: 16px;
  padding: 14px;
  box-shadow: 0 6px 24px rgba(132,204,22,0.18);
`;

const ActionsCell = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 160px;

  @media (min-width: 768px) {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
`;

const CompactButtonGroup = styled(ButtonGroup)`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  & > * {
    flex: 1 1 70px;
  }
`;

const GradientButton = styled.button`
  border: 0;
  color: #14532d;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
  white-space: nowrap;
  &:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(34,197,94,0.35); filter: brightness(1.02); }
  &:active { transform: translateY(0); }
`;

const Lead = () => {
  const [showForm, setShowForm] = useState(false);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editLead, setEditLead] = useState(null);
  const [search, setSearch] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef();
  const [detailLead, setDetailLead] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [fileTitle, setFileTitle] = useState("");
  const [fileToUpload, setFileToUpload] = useState(null);
  const [backendFiles, setBackendFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({ show: false, title: '', message: '', onConfirm: () => { } });

  const filteredLeadsForBulk = leads.filter(lead =>
    lead.companyName && lead.companyName.toLowerCase().includes(search.toLowerCase())
  );
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedLeads = filteredLeadsForBulk.slice(startIndex, endIndex);

  const {
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    isSelected,
    isAllSelected,
    isIndeterminate
  } = useBulkSelection(paginatedLeads);

  const handleShow = () => setShowForm(true);
  const handleClose = () => {
    setShowForm(false);
    setEditLead(null);
  };

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await api.get('/leads');
      setLeads(res.data);
    } catch (err) {
      toast.error('Failed to fetch leads: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({
      show: true,
      title: 'Delete Lead',
      message: 'Are you sure you want to delete this lead?',
      onConfirm: () => handleDelete(id)
    });
  };

  const handleDelete = async (id) => {
    setConfirmModal(prev => ({ ...prev, show: false }));
    try {
      await api.delete(`/leads/${id}`);
      fetchLeads();
      toast.success('Lead deleted successfully');
    } catch (err) {
      toast.error('Failed to delete lead: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEdit = (lead) => {
    setEditLead(lead);
    setShowForm(true);
  };

  const pdfRef = useRef();
  const [pdfLead, setPdfLead] = useState(null);

  // PDF export: fit to one page
  const handleDownload = async (lead) => {
    setPdfLead(lead);
    setDownloading(true);
    setTimeout(async () => {
      const input = pdfRef.current;
      if (!input) {
        console.error('PDF ref is null');
        setDownloading(false);
        setPdfLead(null);
        return;
      }
      await new Promise(res => setTimeout(res, 200));
      try {
        const canvas = await html2canvas(input, {
          scale: 3,
          useCORS: true,
          backgroundColor: '#eff5f1',
          scrollX: 0,
          scrollY: 0,
          windowWidth: input.scrollWidth,
          windowHeight: input.scrollHeight
        });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'p',
          unit: 'mm',
          format: 'a4',
          compress: true
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();

        // Calculate dimensions to maintain aspect ratio
        const imgWidth = pdfWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        // Scale down if height exceeds page, else center vertically
        let finalImgHeight = imgHeight;
        let finalImgWidth = imgWidth;
        let xOffset = 0;
        let yOffset = 0;

        if (imgHeight > pdfHeight) {
          const ratio = pdfHeight / imgHeight;
          finalImgHeight = pdfHeight;
          finalImgWidth = imgWidth * ratio;
          xOffset = (pdfWidth - finalImgWidth) / 2;
        } else {
          yOffset = (pdfHeight - imgHeight) / 2;
        }

        pdf.addImage(imgData, 'PNG', xOffset, yOffset, finalImgWidth, finalImgHeight, undefined, 'FAST');
        pdf.save(`${lead.companyName || 'lead'}-full-form.pdf`);
      } catch (err) {
        console.error('PDF generation error:', err);
        toast.error('Failed to generate PDF: ' + err.message);
      }
      setPdfLead(null);
      setDownloading(false);
    }, 300);
  };

  // Export all leads to Excel, sorted by date
  const handleExportExcel = () => {
    const sortedLeads = [...leads].sort((a, b) => new Date(a.date) - new Date(b.date));
    const data = sortedLeads.map(lead => ({
      'Company Name': lead.companyName,
      'Contact Person': lead.contactPerson,
      'Phone Number': lead.contactNo,
      'Website': lead.websiteSubscription,
      'SEO': lead.seo,
      'Total Amount': lead.actualAmount,
      'Paid': lead.amountReceived,
      'Pending': lead.balanceAmount,
      'Date': lead.date
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
    XLSX.writeFile(workbook, 'leads.xlsx');
  };

  // Import leads from Excel
  const handleImportExcel = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet);
      for (const lead of json) {
        // Map Excel columns to your API fields
        await api.post('/leads', {
          companyName: lead['Company Name'] || '',
          contactPerson: lead['Contact Person'] || '',
          contactNo: lead['Phone Number'] || '',
          websiteSubscription: lead['Website'] || '',
          seo: lead['SEO'] || '',
          actualAmount: lead['Total Amount'] || '',
          amountReceived: lead['Paid'] || '',
          balanceAmount: lead['Pending'] || '',
          date: lead['Date'] || new Date().toISOString().slice(0, 10)
        });
      }
      fetchLeads();
      toast.success('Leads imported successfully!');
    } catch (err) {
      toast.error('Failed to import leads: ' + err.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleShowDetail = (lead) => {
    setDetailLead(lead);
    setShowDetail(true);
  };
  const handleCloseDetail = () => {
    setShowDetail(false);
    setDetailLead(null);
  };

  const handleFileInputChange = (e) => {
    setFileToUpload(e.target.files[0]);
  };

  // Fetch files for the selected lead
  const fetchBackendFiles = useCallback(async (leadId) => {
    if (!leadId) return;
    try {
      const res = await api.get(`/leads/${leadId}/files`);
      setBackendFiles(res.data);
    } catch {
      setBackendFiles([]);
    }
  }, []);

  // When detailLead changes, fetch files
  useEffect(() => {
    if (showDetail && detailLead?._id) {
      fetchBackendFiles(detailLead._id);
    } else {
      setBackendFiles([]);
    }
  }, [showDetail, detailLead, fetchBackendFiles]);

  // Upload file to backend
  const handleFileUpload = async () => {
    if (!fileToUpload || !fileTitle) {
      toast.error("Please provide a file and title.");
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('title', fileTitle);
    try {
      await api.post(`/leads/${detailLead._id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFileTitle("");
      setFileToUpload(null);
      fetchBackendFiles(detailLead._id);
      toast.success('File uploaded successfully');
    } catch (err) {
      toast.error('Failed to upload file: ' + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  return (
    <Page>
      <HeaderBar className="d-flex justify-content-between align-items-center">
        <div>
          <Title>Lead Management</Title>
          <p className="mb-0" style={{ color: '#475569', fontSize: '0.9rem' }}>
            Create and manage your leads
          </p>
        </div>
        <div className="d-flex gap-2">
          <GradientButton onClick={handleShow}>
            Upload The Form
          </GradientButton>
          <GradientButton onClick={handleExportExcel}>
            Export to Excel
          </GradientButton>
          <GradientButton
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            disabled={importing}
          >
            {importing ? 'Importing...' : 'Import from Excel'}
          </GradientButton>
          <input
            type="file"
            accept=".xlsx,.xls"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleImportExcel}
          />
        </div>
      </HeaderBar>

      <GlassPanel>
        <div className="mb-3">
          <input
            type="text"
            className="form-control"
            placeholder="Search by Company Name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              maxWidth: 300,
              borderColor: '#a3e635',
              borderRadius: '999px',
              padding: '8px 16px'
            }}
          />
        </div>

        {/* Modal for Lead Form */}
        <Modal show={showForm} onHide={handleClose} size="xl">
          <Modal.Header closeButton>
            <Modal.Title>{editLead ? 'Edit Lead' : 'Create New Lead'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <LeadForm onFormSubmit={handleClose} onLeadSaved={fetchLeads} lead={editLead} />
          </Modal.Body>
        </Modal>

        <h5 className="mt-4" style={{ color: '#14532d', fontWeight: 700 }}>Saved Leads</h5>
        {loading ? (
          <div className="text-center py-4" style={{ color: '#64748b' }}>
            Loading leads...
          </div>
        ) : (
          <>
            {/* Pagination Controls - Top */}
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <span style={{ color: '#475569', fontSize: '0.9rem' }}>Show:</span>
                <select
                  className="form-select form-select-sm"
                  style={{ width: 'auto', borderColor: '#a3e635' }}
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span style={{ color: '#475569', fontSize: '0.9rem' }}>entries</span>
              </div>
              <div style={{ color: '#475569', fontSize: '0.9rem' }}>
                Showing {Math.min((currentPage - 1) * itemsPerPage + 1, leads.filter(lead => lead.companyName && lead.companyName.toLowerCase().includes(search.toLowerCase())).length)} to {Math.min(currentPage * itemsPerPage, leads.filter(lead => lead.companyName && lead.companyName.toLowerCase().includes(search.toLowerCase())).length)} of {leads.filter(lead => lead.companyName && lead.companyName.toLowerCase().includes(search.toLowerCase())).length} leads
              </div>
            </div>

            <Table striped bordered hover responsive className="mt-3">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <Form.Check
                      type="checkbox"
                      checked={isAllSelected}
                      ref={input => {
                        if (input) input.indeterminate = isIndeterminate;
                      }}
                      onChange={selectAll}
                    />
                  </th>
                  <th>Company Name</th>
                  <th>Contact Person</th>
                  <th>Phone Number</th>
                  <th>Website</th>
                  <th>SEO</th>
                  <th>Total Amount</th>
                  <th>Paid</th>
                  <th>Pending</th>
                  <th>Date</th>
                  <th style={{ minWidth: 190 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLeads.map(lead => (
                  <tr key={lead._id}>
                    <td>
                      <Form.Check
                        type="checkbox"
                        checked={isSelected(lead._id)}
                        onChange={() => toggleSelect(lead._id)}
                      />
                    </td>
                    <td>{lead.companyName}</td>
                    <td>{lead.contactPerson}</td>
                    <td>{lead.contactNo}</td>
                    <td>{lead.websiteSubscription}</td>
                    <td>{lead.seo}</td>
                    <td>{lead.actualAmount}</td>
                    <td>{lead.amountReceived}</td>
                    <td>{lead.balanceAmount}</td>
                    <td>{lead.date ? new Date(lead.date).toLocaleDateString() : ''}</td>
                    <td>
                      <ActionsCell>
                        <CompactButtonGroup>
                          <Button size="sm" variant="info" onClick={() => handleShowDetail(lead)}>
                            Detail
                          </Button>
                          <DownloadSwitch
                            onClick={() => handleDownload(lead)}
                            loading={downloading && (pdfLead?._id === lead._id)}
                            startLabel="Download"
                            endLabel="Open"
                            size="sm"
                          />
                          <Button size="sm" variant="warning" onClick={() => handleEdit(lead)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => handleDeleteClick(lead._id)}>
                            Delete
                          </Button>
                        </CompactButtonGroup>
                      </ActionsCell>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>

            {/* Pagination Controls - Bottom */}
            {(() => {
              const filteredLeads = leads.filter(lead =>
                lead.companyName && lead.companyName.toLowerCase().includes(search.toLowerCase())
              );
              const totalPages = Math.ceil(filteredLeads.length / itemsPerPage);

              if (totalPages <= 1) return null;

              const getPageNumbers = () => {
                const pages = [];
                const maxVisiblePages = 5;

                if (totalPages <= maxVisiblePages) {
                  for (let i = 1; i <= totalPages; i++) {
                    pages.push(i);
                  }
                } else {
                  if (currentPage <= 3) {
                    for (let i = 1; i <= 4; i++) {
                      pages.push(i);
                    }
                    pages.push('...');
                    pages.push(totalPages);
                  } else if (currentPage >= totalPages - 2) {
                    pages.push(1);
                    pages.push('...');
                    for (let i = totalPages - 3; i <= totalPages; i++) {
                      pages.push(i);
                    }
                  } else {
                    pages.push(1);
                    pages.push('...');
                    for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                      pages.push(i);
                    }
                    pages.push('...');
                    pages.push(totalPages);
                  }
                }
                return pages;
              };

              return (
                <nav className="d-flex justify-content-center mt-3">
                  <ul className="pagination">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>
                    </li>

                    {getPageNumbers().map((page, index) => (
                      <li
                        key={index}
                        className={`page-item ${page === currentPage ? 'active' : ''} ${page === '...' ? 'disabled' : ''}`}
                      >
                        {page === '...' ? (
                          <span className="page-link">...</span>
                        ) : (
                          <button
                            className="page-link"
                            onClick={() => setCurrentPage(page)}
                          >
                            {page}
                          </button>
                        )}
                      </li>
                    ))}

                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              );
            })()}
          </>
        )}
      </GlassPanel>

      {/* Detail Modal */}
      <Modal show={showDetail} onHide={handleCloseDetail}>
        <Modal.Header closeButton>
          <Modal.Title>Lead Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detailLead && (
            <div>
              <h5>CUSTOMER DETAILS</h5>
              <p><strong>Company Name:</strong> {detailLead.companyName}</p>
              <p><strong>Address:</strong> {detailLead.address}</p>
              <p><strong>Contact Person:</strong> {detailLead.contactPerson}</p>
              <p><strong>Pin Code:</strong> {detailLead.pinCode}</p>
              <p><strong>Mail Address:</strong> {detailLead.mailAddress}</p>
              <p><strong>Contact No:</strong> {detailLead.contactNo}</p>
              <p><strong>GST No:</strong> {detailLead.gstNo}</p>
              <p><strong>Date:</strong> {detailLead.date ? new Date(detailLead.date).toLocaleDateString() : ''}</p>
              {detailLead.profileImage && <div><strong>Profile Image:</strong><br /><img src={detailLead.profileImage} alt="Profile" style={{ width: 120, height: 120, objectFit: 'cover', border: '1px solid #ccc' }} /></div>}
              <hr />
              <h5>PROJECT DETAILS</h5>
              <p><strong>Website Subscription:</strong> {detailLead.websiteSubscription}</p>
              <p><strong>No. of Pages:</strong> {detailLead.noOfPages}</p>
              <p><strong>Domain Name:</strong> {detailLead.domainName}</p>
              <p><strong>SEO:</strong> {detailLead.seo}</p>
              <p><strong>No. of Keywords:</strong> {detailLead.noOfKeywords}</p>
              <p><strong>Additional Plans:</strong> {detailLead.additionalPlans && typeof detailLead.additionalPlans === 'object' ? Object.entries(detailLead.additionalPlans).filter(([, v]) => v).map(([k]) => k).join(', ') : detailLead.additionalPlans}</p>
              <hr />
              <h5>PAYMENT DETAILS</h5>
              <p><strong>Actual Amount:</strong> {detailLead.actualAmount}</p>
              <p><strong>GST:</strong> {detailLead.gst}</p>
              <p><strong>Amount Received:</strong> {detailLead.amountReceived}</p>
              <p><strong>Payment Through:</strong> {detailLead.paymentThrough}</p>
              <p><strong>Balance Amount:</strong> {detailLead.balanceAmount}</p>
              <p><strong>Amount in Rupees:</strong> {detailLead.amountInRupees}</p>
              <p><strong>Bank Name:</strong> {detailLead.bankName}</p>
              <p><strong>Cheque Date:</strong> {detailLead.chequeDate}</p>
              <p><strong>Cheque No:</strong> {detailLead.chequeNo}</p>
              <hr />
              <h5>Upload Files</h5>
              <div className="mb-3">
                <input
                  type="text"
                  className="form-control mb-2"
                  placeholder="File Title"
                  value={fileTitle}
                  onChange={e => setFileTitle(e.target.value)}
                  style={{ maxWidth: 300 }}
                />
                <input
                  type="file"
                  className="form-control mb-2"
                  onChange={handleFileInputChange}
                  style={{ maxWidth: 300 }}
                />
                <Button variant="primary" onClick={handleFileUpload} disabled={!fileToUpload || !fileTitle || uploading}>
                  {uploading ? 'Uploading...' : 'Upload File'}
                </Button>
              </div>
              <h6>Uploaded Files</h6>
              <Table striped bordered hover responsive size="sm">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Upload Date</th>
                    <th>File</th>
                  </tr>
                </thead>
                <tbody>
                  {backendFiles.length === 0 ? (
                    <tr><td colSpan={3}>No files uploaded.</td></tr>
                  ) : (
                    backendFiles.map((f) => (
                      <tr key={f._id}>
                        <td>{f.title}</td>
                        <td>{new Date(f.uploadDate).toLocaleString()}</td>
                        <td>
                          <a href={`/api/leads/files/${f._id}`} target="_blank" rel="noopener noreferrer">View</a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              <hr />
              <h5>SIGNATURES</h5>
              {detailLead.customerSignature && <div><strong>Customer Signature:</strong><br /><img src={detailLead.customerSignature} alt="Customer Signature" style={{ width: 200, height: 80, objectFit: 'contain', border: '1px solid #ccc' }} /></div>}
              {detailLead.executiveSignature && <div><strong>Executive Signature:</strong><br /><img src={detailLead.executiveSignature} alt="Executive Signature" style={{ width: 200, height: 80, objectFit: 'contain', border: '1px solid #ccc' }} /></div>}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseDetail}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Hidden full form for PDF generation */}
      {pdfLead && (
        <div style={{ position: 'fixed', left: '-999px', top: 0, zIndex: -2 }}>
          <LeadFormPDFDesign ref={pdfRef} data={pdfLead} />
        </div>
      )}
      {downloading && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="alert alert-info">Generating PDF, please wait...</div>
        </div>
      )}

      <BulkActionBar
        count={selectedIds.length}
        onClear={clearSelection}
        actions={[
          {
            label: 'Delete',
            variant: 'danger',
            icon: 'fas fa-trash',
            onClick: async () => {
              if (window.confirm(`Delete ${selectedIds.length} leads?`)) {
                try {
                  await api.delete('/leads/bulk-delete', { data: { ids: selectedIds } });
                  toast.success('Leads deleted');
                  clearSelection();
                  fetchLeads();
                } catch (err) {
                  toast.error('Failed to delete leads');
                }
              }
            }
          }
        ]}
      />
    </Page>
  );
};

export default Lead;