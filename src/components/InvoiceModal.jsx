import React, { useState, useEffect } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { jsPDF } from 'jspdf';
import logoImage from '../assets/logo1.png';
import './InvoiceModal.css';
import DownloadSwitch from './common/DownloadSwitch';
import { companyConfig } from '../config/companyConfig';


const InvoiceModal = ({ show, onHide, companyInfo }) => {
  const [invoiceData, setInvoiceData] = useState({
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    clientName: '',
    clientAddress: '',
    items: [
      { description: '', quantity: 1, rate: 0, amount: 0 }
    ],
    taxType: 'IGST', // Default to IGST, can be changed to CGST/SGST
    taxRate: 18,
    cgstRate: 9, // Half of 18% for CGST
    sgstRate: 9, // Half of 18% for SGST
    notes: ''
  });

  const defaultCompanyInfo = {
    name: companyConfig.legalName || companyConfig.name,
    address: companyConfig.address,
    addressLine2: `${companyConfig.city}, ${companyConfig.state} - ${companyConfig.pincode}`,
    city: companyConfig.city,
    state: companyConfig.state,
    country: companyConfig.country,
    gstin: companyConfig.gstin
  };
  const company = companyInfo || defaultCompanyInfo;

  useEffect(() => {
    // Generate a random invoice number
    const randomInvoiceNumber = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    setInvoiceData(prev => ({
      ...prev,
      invoiceNumber: randomInvoiceNumber
    }));
  }, []);

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...invoiceData.items];
    updatedItems[index][field] = value;

    if (field === 'quantity' || field === 'rate') {
      updatedItems[index].amount = (updatedItems[index].quantity * updatedItems[index].rate).toFixed(2);
    }

    setInvoiceData({
      ...invoiceData,
      items: updatedItems
    });
  };

  const addItem = () => {
    setInvoiceData({
      ...invoiceData,
      items: [...invoiceData.items, { description: '', quantity: 1, rate: 0, amount: 0 }]
    });
  };

  const removeItem = (index) => {
    if (invoiceData.items.length > 1) {
      const updatedItems = invoiceData.items.filter((_, i) => i !== index);
      setInvoiceData({
        ...invoiceData,
        items: updatedItems
      });
    }
  };

  const calculateSubtotal = () => {
    return invoiceData.items.reduce((sum, item) => sum + parseFloat(item.amount), 0);
  };

  const calculateIGST = () => {
    return (calculateSubtotal() * invoiceData.taxRate / 100);
  };

  const calculateCGST = () => {
    return (calculateSubtotal() * invoiceData.cgstRate / 100);
  };

  const calculateSGST = () => {
    return (calculateSubtotal() * invoiceData.sgstRate / 100);
  };

  const calculateTotal = () => {
    if (invoiceData.taxType === 'IGST') {
      return calculateSubtotal() + calculateIGST();
    } else {
      return calculateSubtotal() + calculateCGST() + calculateSGST();
    }
  };

  const printInvoice = () => {
    window.print();
  };

  const downloadPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Set font and size
    doc.setFont('helvetica');
    doc.setFontSize(12);

    // Add company logo (placeholder for now)
    // In a real implementation, you would add the actual logo image
    // doc.addImage(logoImage, 'PNG', 20, 15, 30, 30);

    // Add company information with better formatting
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(company.name, 20, 20);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(company.address, 20, 30);
    doc.text(`${company.city}, ${company.state}`, 20, 37);
    doc.text(`${company.country}`, 20, 44);
    doc.text(`GSTIN: ${company.gstin}`, 20, 51);

    // Add invoice title
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE', 150, 20);

    // Add invoice details
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Invoice #: ${invoiceData.invoiceNumber}`, 150, 35);
    doc.text(`Date: ${invoiceData.date}`, 150, 42);
    doc.text(`Due Date: ${invoiceData.dueDate}`, 150, 49);

    // Add client information
    doc.setFont('helvetica', 'bold');
    doc.text('Bill To:', 20, 65);

    doc.setFont('helvetica', 'normal');
    doc.text(invoiceData.clientName, 20, 72);
    // Split client address into multiple lines if needed
    const clientAddressLines = doc.splitTextToSize(invoiceData.clientAddress, 80);
    doc.text(clientAddressLines, 20, 79);

    // Add items table with perfect alignment
    const startY = 95 + (clientAddressLines.length * 7);
    const rowHeight = 10;

    // Table headers
    doc.setFont('helvetica', 'bold');
    doc.setFillColor(245, 245, 245);
    doc.rect(20, startY - 7, 170, 10, 'F'); // Background for header
    doc.text('Description', 22, startY);
    doc.text('Qty', 90, startY);
    doc.text('Rate', 105, startY);
    doc.text('CGST', 125, startY);
    doc.text('SGST', 145, startY);
    doc.text('Amount', 165, startY);

    // Table rows
    doc.setFont('helvetica', 'normal');
    invoiceData.items.forEach((item, index) => {
      const y = startY + (index + 1) * rowHeight;
      const amount = parseFloat(item.amount);
      const cgst = invoiceData.taxType === 'CGST/SGST' ? (amount * 0.09).toFixed(2) : '0.00';
      const sgst = invoiceData.taxType === 'CGST/SGST' ? (amount * 0.09).toFixed(2) : '0.00';

      // Split description into multiple lines if needed
      const descriptionLines = doc.splitTextToSize(item.description, 30);
      doc.text(descriptionLines, 22, y - 3);

      doc.text(item.quantity.toString(), 90, y);
      doc.text(item.rate.toString(), 105, y);
      doc.text(cgst, 125, y);
      doc.text(sgst, 145, y);
      doc.text(amount.toFixed(2), 165, y);
    });

    // Draw table borders
    const tableHeight = (invoiceData.items.length + 1) * rowHeight;
    doc.rect(20, startY - 7, 170, tableHeight); // Outer border
    doc.line(20, startY + 3, 190, startY + 3); // Header separator
    doc.line(85, startY - 7, 85, startY - 7 + tableHeight); // Qty column
    doc.line(100, startY - 7, 100, startY - 7 + tableHeight); // Rate column
    doc.line(120, startY - 7, 120, startY - 7 + tableHeight); // CGST column
    doc.line(140, startY - 7, 140, startY - 7 + tableHeight); // SGST column
    doc.line(160, startY - 7, 160, startY - 7 + tableHeight); // Amount column

    // Add totals
    const totalsY = startY + tableHeight + 15;
    doc.setFont('helvetica', 'bold');
    doc.text('Subtotal:', 130, totalsY);
    doc.text(`₹${calculateSubtotal().toFixed(2)}`, 165, totalsY);

    if (invoiceData.taxType === 'IGST') {
      doc.text(`IGST (${invoiceData.taxRate}%):`, 130, totalsY + 7);
      doc.text(`₹${calculateIGST().toFixed(2)}`, 165, totalsY + 7);
    } else {
      doc.text(`CGST (${invoiceData.cgstRate}%):`, 130, totalsY + 7);
      doc.text(`₹${calculateCGST().toFixed(2)}`, 165, totalsY + 7);

      doc.text(`SGST (${invoiceData.sgstRate}%):`, 130, totalsY + 14);
      doc.text(`₹${calculateSGST().toFixed(2)}`, 165, totalsY + 14);
    }

    // Total line
    doc.setDrawColor(0, 0, 0);
    doc.line(130, totalsY + (invoiceData.taxType === 'IGST' ? 10 : 20), 190, totalsY + (invoiceData.taxType === 'IGST' ? 10 : 20));

    doc.setFontSize(14);
    doc.text('Total:', 130, totalsY + (invoiceData.taxType === 'IGST' ? 17 : 27));
    doc.text(`₹${calculateTotal().toFixed(2)}`, 165, totalsY + (invoiceData.taxType === 'IGST' ? 17 : 27));

    // Add notes
    if (invoiceData.notes) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      const notesY = totalsY + (invoiceData.taxType === 'IGST' ? 30 : 40);
      doc.text('Notes:', 20, notesY);
      const notesLines = doc.splitTextToSize(invoiceData.notes, 170);
      doc.text(notesLines, 20, notesY + 7);
    }

    // Add terms and conditions
    const termsY = totalsY + (invoiceData.taxType === 'IGST' ? 45 : 55);
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Conditions:', 20, termsY);

    doc.setFont('helvetica', 'normal');
    doc.text('Payment is due within 30 days of invoice date.', 20, termsY + 7);
    doc.text('Late payments may incur additional fees.', 20, termsY + 14);

    // Add signature sections
    const signatureY = termsY + 25;
    doc.setFont('helvetica', 'bold');
    doc.text('Customer Signature', 30, signatureY);
    doc.text('Authorized Signature', 140, signatureY);

    doc.line(20, signatureY + 5, 80, signatureY + 5); // Customer signature line
    doc.line(130, signatureY + 5, 190, signatureY + 5); // Authorized signature line

    // Save the PDF
    doc.save(`invoice-${invoiceData.invoiceNumber}.pdf`);
  };

  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Generate Invoice</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div id="invoice" className="invoice-container">
          {/* Invoice Header */}
          <div className="invoice-header text-center mb-4">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                {/* Company Logo */}
                <img src={logoImage} alt="Company Logo" className="invoice-logo" />
              </div>
              <div className="text-end">
                <h2 className="mb-1">{company.name}</h2>
                <p className="mb-0">{company.address}</p>
                <p className="mb-0">Phone: {company.addressLine2}</p>
                <p className="mb-0">{company.city}, {company.state}</p>
                <p className="mb-0">{company.country}</p>
                <p className="mb-0">GSTIN: {company.gstin}</p>
              </div>
            </div>
            <hr className="my-4" />
          </div>

          {/* Invoice Title */}
          <div className="text-center mb-4">
            <h3 className="fw-bold">INVOICE</h3>
          </div>

          {/* Invoice Details */}
          <div className="row mb-4">
            <div className="col-md-6">
              <h5>Bill To:</h5>
              <div className="mb-2">
                <input
                  type="text"
                  className="form-control mb-2"
                  placeholder="Client Name"
                  value={invoiceData.clientName}
                  onChange={(e) => setInvoiceData({ ...invoiceData, clientName: e.target.value })}
                />
                <textarea
                  className="form-control"
                  placeholder="Client Address"
                  rows="3"
                  value={invoiceData.clientAddress}
                  onChange={(e) => setInvoiceData({ ...invoiceData, clientAddress: e.target.value })}
                ></textarea>
              </div>
            </div>
            <div className="col-md-6 text-end">
              <table className="table table-borderless">
                <tbody>
                  <tr>
                    <td className="fw-bold">Invoice #:</td>
                    <td>{invoiceData.invoiceNumber}</td>
                  </tr>
                  <tr>
                    <td className="fw-bold">Date:</td>
                    <td>
                      <input
                        type="date"
                        className="form-control"
                        value={invoiceData.date}
                        onChange={(e) => setInvoiceData({ ...invoiceData, date: e.target.value })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <td className="fw-bold">Due Date:</td>
                    <td>
                      <input
                        type="date"
                        className="form-control"
                        value={invoiceData.dueDate}
                        onChange={(e) => setInvoiceData({ ...invoiceData, dueDate: e.target.value })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <td className="fw-bold">Tax Type:</td>
                    <td>
                      <select
                        className="form-control"
                        value={invoiceData.taxType}
                        onChange={(e) => setInvoiceData({ ...invoiceData, taxType: e.target.value })}
                      >
                        <option value="IGST">IGST</option>
                        <option value="CGST/SGST">CGST/SGST</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Invoice Items */}
          <div className="mb-4">
            <h5>Items</h5>
            <div className="table-responsive">
              <table className="table table-bordered invoice-table">
                <thead className="table-light">
                  <tr>
                    <th>Description</th>
                    <th className="text-center" width="80">Quantity</th>
                    <th className="text-center" width="80">Rate (₹)</th>
                    <th className="text-center" width="80">CGST (9%)</th>
                    <th className="text-center" width="80">SGST (9%)</th>
                    <th className="text-center" width="100">Amount (₹)</th>
                    <th className="text-center" width="80">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceData.items.map((item, index) => {
                    const amount = parseFloat(item.amount);
                    const cgst = invoiceData.taxType === 'CGST/SGST' ? (amount * 0.09).toFixed(2) : '0.00';
                    const sgst = invoiceData.taxType === 'CGST/SGST' ? (amount * 0.09).toFixed(2) : '0.00';

                    return (
                      <tr key={index}>
                        <td>
                          <input
                            type="text"
                            className="form-control"
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          />
                        </td>
                        <td className="text-center">
                          <input
                            type="number"
                            className="form-control text-center"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                          />
                        </td>
                        <td className="text-center">
                          <input
                            type="number"
                            className="form-control text-center"
                            value={item.rate}
                            onChange={(e) => handleItemChange(index, 'rate', parseFloat(e.target.value) || 0)}
                          />
                        </td>
                        <td className="text-center">{cgst}</td>
                        <td className="text-center">{sgst}</td>
                        <td className="text-center">{amount.toFixed(2)}</td>
                        <td className="text-center">
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => removeItem(index)}
                            disabled={invoiceData.items.length <= 1}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button className="btn btn-secondary" onClick={addItem}>Add Item</button>
          </div>

          {/* Invoice Summary */}
          <div className="row">
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label fw-bold">Notes</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={invoiceData.notes}
                  onChange={(e) => setInvoiceData({ ...invoiceData, notes: e.target.value })}
                  placeholder="Additional notes or terms"
                ></textarea>
              </div>
            </div>
            <div className="col-md-6">
              <table className="table table-borderless">
                <tbody>
                  <tr>
                    <td className="fw-bold">Subtotal:</td>
                    <td className="text-end">₹{calculateSubtotal().toFixed(2)}</td>
                  </tr>
                  {invoiceData.taxType === 'IGST' ? (
                    <tr>
                      <td className="fw-bold">
                        IGST ({invoiceData.taxRate}%):
                      </td>
                      <td className="text-end">₹{calculateIGST().toFixed(2)}</td>
                    </tr>
                  ) : (
                    <>
                      <tr>
                        <td className="fw-bold">
                          CGST ({invoiceData.cgstRate}%):
                        </td>
                        <td className="text-end">₹{calculateCGST().toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="fw-bold">
                          SGST ({invoiceData.sgstRate}%):
                        </td>
                        <td className="text-end">₹{calculateSGST().toFixed(2)}</td>
                      </tr>
                    </>
                  )}
                  <tr className="table-light">
                    <td className="fw-bold">Total:</td>
                    <td className="text-end fw-bold">₹{calculateTotal().toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div className="mt-4">
            <p className="fw-bold mb-1">Terms & Conditions:</p>
            <p className="small">Payment is due within 30 days of invoice date.</p>
          </div>

          {/* Signature Section */}
          <div className="row mt-5">
            <div className="col-md-6">
              <p className="mb-0 fw-bold">Customer Signature</p>
              <p className="mt-4 pt-2 border-top">___________________________</p>
            </div>
            <div className="col-md-6 text-end">
              <p className="mb-0 fw-bold">Authorized Signature</p>
              <p className="mt-4 pt-2 border-top">___________________________</p>
            </div>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        <Button variant="info" onClick={printInvoice}>
          Print
        </Button>
        <DownloadSwitch onClick={downloadPDF} startLabel="Download PDF" endLabel="Open" />
      </Modal.Footer>
    </Modal>
  );
};

export default InvoiceModal;