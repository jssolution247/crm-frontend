import React, { useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Image,
} from "react-bootstrap";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import api from '../api/axios';
import DownloadSwitch from '../components/common/DownloadSwitch';
// import LeadFormPDFDesign from './LeadFormPDFDesign'; // Using inline component to ensure latest version

const LeadForm = ({ onFormSubmit, onLeadSaved, lead }) => {
  const [formData, setFormData] = useState({
    // Customer Details
    companyName: lead?.companyName || "",
    address: lead?.address || "",
    contactPerson: lead?.contactPerson || "",
    pinCode: lead?.pinCode || "",
    mailAddress: lead?.mailAddress || "",
    contactNo: lead?.contactNo || "",
    gstNo: lead?.gstNo || "",
    profileImage: lead?.profileImage || null,
    date: lead?.date || new Date().toISOString().slice(0, 10),

    // Project Details
    websiteSubscription: lead?.websiteSubscription || "",
    noOfPages: lead?.noOfPages || "",
    domainName: lead?.domainName || "",
    seo: lead?.seo || "",
    noOfKeywords: lead?.noOfKeywords || "",
    additionalPlans: lead?.additionalPlans || {
      aso: false,
      smo: false,
      smm: false,
      youtube: false,
      ads: false,
      mobileApp: false,
      dynamicWebsite: false,
      emailMarketing: false,
      ecommerce: false,
    },
    post: lead?.post || "", // Added missing post field
    noOfPosts: lead?.noOfPosts || "", // Added missing noOfPosts field

    // Payment Details
    actualAmount: lead?.actualAmount || "",
    gst: lead?.gst || "",
    amountReceived: lead?.amountReceived || "",
    paymentThrough: lead?.paymentThrough || "By Cheque",
    balanceAmount: lead?.balanceAmount || "",
    amountInRupees: lead?.amountInRupees || "",
    bankName: lead?.bankName || "",
    chequeDate: lead?.chequeDate || "",
    chequeNo: lead?.chequeNo || "",

    // Signatures
    customerSignature: lead?.customerSignature || null,
    executiveSignature: lead?.executiveSignature || null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const formRef = React.useRef();
  const printRef = React.useRef(); // Ref for the print format component

  React.useEffect(() => {
    if (lead) {
      setFormData({
        companyName: lead.companyName || "",
        address: lead.address || "",
        contactPerson: lead.contactPerson || "",
        pinCode: lead.pinCode || "",
        mailAddress: lead.mailAddress || "",
        contactNo: lead.contactNo || "",
        gstNo: lead.gstNo || "",
        profileImage: lead.profileImage || null,
        date: lead.date || new Date().toISOString().slice(0, 10),
        websiteSubscription: lead.websiteSubscription || "",
        noOfPages: lead.noOfPages || "",
        domainName: lead.domainName || "",
        seo: lead.seo || "",
        noOfKeywords: lead.noOfKeywords || "",
        additionalPlans: lead.additionalPlans || {
          aso: false,
          smo: false,
          smm: false,
          youtube: false,
          ads: false,
          mobileApp: false,
          dynamicWebsite: false,
          emailMarketing: false,
          ecommerce: false,
        },
        post: lead.post || "", // Added missing post field
        noOfPosts: lead.noOfPosts || "", // Added missing noOfPosts field
        actualAmount: lead.actualAmount || "",
        gst: lead.gst || "",
        amountReceived: lead.amountReceived || "",
        paymentThrough: lead.paymentThrough || "By Cheque",
        balanceAmount: lead.balanceAmount || "",
        amountInRupees: lead.amountInRupees || "",
        bankName: lead.bankName || "",
        chequeDate: lead.chequeDate || "",
        chequeNo: lead.chequeNo || "",
        customerSignature: lead.customerSignature || null,
        executiveSignature: lead.executiveSignature || null,
      });
    }
  }, [lead]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleCheckboxChange = (e) => {
    const { name, checked } = e.target;
    setFormData({
      ...formData,
      additionalPlans: { ...formData.additionalPlans, [name]: checked },
    });
  };

  const handleRadioChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Helper to convert file to base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e) => {
    const { name, files } = e.target;
    console.log(`Uploading file for ${name}`, files[0]);
    if (files.length > 0) {
      const base64 = await fileToBase64(files[0]);
      setFormData({
        ...formData,
        [name]: base64,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (lead && lead._id) {
        await api.put(`/leads/${lead._id}`, formData);
      } else {
        await api.post('/leads', formData);
      }
      setShowDownload(true);
      if (onLeadSaved) onLeadSaved();
      if (onFormSubmit) onFormSubmit();
    } catch (err) {
      alert('Failed to save lead: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPDF = async () => {
    // Strategy: Force the preview to be visible (if not already), capture it, then hide it if it wasn't valid.
    const wasPreviewOpen = showPreview;

    if (!wasPreviewOpen) {
      setShowPreview(true);
      // Wait for render
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Give browser a moment to paint frames
    await new Promise(resolve => setTimeout(resolve, 500));

    const input = printRef.current;

    if (!input) {
      alert("Print component not found!");
      return;
    }

    try {
      const canvas = await html2canvas(input, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        logging: false,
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

      // Use actual canvas dimensions for scaling
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // If text is still too long, scale it down to fit one page height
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
      pdf.save(`Lead_Form_${formData.companyName || 'JOTHI'}.pdf`);
    } catch (error) {
      console.error("PDF Generation Error", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      if (!wasPreviewOpen) {
        setShowPreview(false);
      }
    }
  };

  return (
    <div>
      <div ref={formRef}>
        <Container className="my-5">
          <Card className="p-4">
            <Card.Body>
              {/* Header */}
              <Row className="mb-4 align-items-center">
                <Col md={2}>
                  <Image src="https://bnytechnologies.in/img/logo.png" alt="Jothi Software Solutions" fluid />
                </Col>
                <Col md={10} className="text-center">
                  <h4 className="mb-0">Jothi Software Solutions</h4>
                  <p className="mb-0">
                    Fourth Floor, No 624, Khivraj Building, Third Floor, Anna
                    Salai, Thousand Lights West, Chennai, Tamil Nadu 600006
                  </p>
                  <p className="mb-0">
                    www.bnytechnologies.com | info@bnytechnologies
                  </p>
                  <p>customer support - 9941070555</p>
                </Col>
              </Row>

              <Form onSubmit={handleSubmit}>
                {/* Customer Details */}
                <Card className="mb-4">
                  <Card.Header as="h5">CUSTOMER DETAILS</Card.Header>
                  <Card.Body>
                    <Row>
                      <Col md={8}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={3}>
                            Company Name
                          </Form.Label>
                          <Col sm={9}>
                            <Form.Control
                              type="text"
                              name="companyName"
                              value={formData.companyName}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={3}>
                            Address
                          </Form.Label>
                          <Col sm={9}>
                            <Form.Control
                              as="textarea"
                              rows={3}
                              name="address"
                              value={formData.address}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                        <Row>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={6}>
                                Contact Person
                              </Form.Label>
                              <Col sm={6}>
                                <Form.Control
                                  type="text"
                                  name="contactPerson"
                                  value={formData.contactPerson}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={4}>
                                Pin Code
                              </Form.Label>
                              <Col sm={8}>
                                <Form.Control
                                  type="text"
                                  name="pinCode"
                                  value={formData.pinCode}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                        </Row>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={3}>
                            Mail Address
                          </Form.Label>
                          <Col sm={9}>
                            <Form.Control
                              type="email"
                              name="mailAddress"
                              value={formData.mailAddress}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                        <Row>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={6}>
                                Contact No
                              </Form.Label>
                              <Col sm={6}>
                                <Form.Control
                                  type="tel"
                                  name="contactNo"
                                  value={formData.contactNo}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={4}>
                                GST NO
                              </Form.Label>
                              <Col sm={8}>
                                <Form.Control
                                  type="text"
                                  name="gstNo"
                                  value={formData.gstNo}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                        </Row>
                      </Col>
                      <Col
                        md={4}
                        className="d-flex flex-column align-items-center"
                      >
                        <div
                          className="border d-flex justify-content-center align-items-center mb-2"
                          style={{
                            width: "150px",
                            height: "150px",
                            backgroundColor: "#f8f9fa",
                          }}
                        >
                          {formData.profileImage ? (
                            <Image
                              src={formData.profileImage}
                              alt="Profile"
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : (
                            <span>Profile</span>
                          )}
                        </div>
                        <Form.Control
                          type="file"
                          name="profileImage"
                          onChange={handleFileChange}
                          accept="image/*"
                          className="mb-2"
                        />
                        <Form.Control
                          type="date"
                          name="date"
                          value={formData.date}
                          onChange={handleInputChange}
                        />
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>

                {/* Project Details */}
                <Card className="mb-4">
                  <Card.Header as="h5">PROJECT DETAILS</Card.Header>
                  <Card.Body>
                    <Row className="align-items-center mb-3">
                      <Col md={1}>
                        <b>SNO</b>
                      </Col>
                      <Col md={11}>
                        <b>SUBSCRIPTION</b>
                      </Col>
                    </Row>
                    {/* Website */}
                    <Row className="align-items-center mb-3 p-2 border rounded">
                      <Col md={1}>1</Col>
                      <Col md={2}>
                        <b>WEBSITE</b>
                      </Col>
                      <Col md={5}>
                        <Form.Check
                          inline
                          label="Bronze"
                          name="websiteSubscription"
                          type="radio"
                          value="bronze"
                          checked={formData.websiteSubscription === "bronze"}
                          onChange={handleRadioChange}
                        />
                        <Form.Check
                          inline
                          label="Silver"
                          name="websiteSubscription"
                          type="radio"
                          value="silver"
                          checked={formData.websiteSubscription === "silver"}
                          onChange={handleRadioChange}
                        />
                        <Form.Check
                          inline
                          label="Gold"
                          name="websiteSubscription"
                          type="radio"
                          value="gold"
                          checked={formData.websiteSubscription === "gold"}
                          onChange={handleRadioChange}
                        />
                        <Form.Check
                          inline
                          label="Platinum"
                          name="websiteSubscription"
                          type="radio"
                          value="platinum"
                          checked={formData.websiteSubscription === "platinum"}
                          onChange={handleRadioChange}
                        />
                      </Col>
                      <Col md={2}>
                        <Form.Control
                          type="text"
                          placeholder="No Pages"
                          name="noOfPages"
                          value={formData.noOfPages}
                          onChange={handleInputChange}
                        />
                      </Col>
                      <Col md={2}>
                        <Form.Control
                          type="text"
                          placeholder="Domain Name"
                          name="domainName"
                          value={formData.domainName}
                          onChange={handleInputChange}
                        />
                      </Col>
                    </Row>
                    {/* SEO */}
                    <Row className="align-items-center mb-3 p-2 border rounded">
                      <Col md={1}>2</Col>
                      <Col md={2}>
                        <b>Number of Keywords</b>
                      </Col>
                      <Col md={5}>
                        <Form.Check
                          inline
                          label="Limited"
                          name="seo"
                          type="radio"
                          value="limited"
                          checked={formData.seo === "limited"}
                          onChange={handleRadioChange}
                        />
                        <Form.Check
                          inline
                          label="Unlimited"
                          name="seo"
                          type="radio"
                          value="unlimited"
                          checked={formData.seo === "unlimited"}
                          onChange={handleRadioChange}
                        />
                      </Col>
                      <Col md={4}>
                        <Form.Control
                          type="text"
                          placeholder="No Of Keywords"
                          name="noOfKeywords"
                          value={formData.noOfKeywords}
                          onChange={handleInputChange}
                        />
                      </Col>
                    </Row>
                    {/* Additional Plans */}
                    <Row className="align-items-center p-2 border rounded">
                      <Col md={1}>3</Col>
                      <Col md={2}>
                        <b>ADDITIONAL PLANS</b>
                      </Col>
                      <Col md={9}>
                        <Row>
                          <Col md={4}>
                            <Form.Check
                              label="SEO"
                              name="aso"
                              checked={formData.additionalPlans?.aso}
                              onChange={handleCheckboxChange}
                            />
                            <Form.Check
                              label="SMO"
                              name="smo"
                              checked={formData.additionalPlans?.smo}
                              onChange={handleCheckboxChange}
                            />
                            <Form.Check
                              label="SMM"
                              name="smm"
                              checked={formData.additionalPlans?.smm}
                              onChange={handleCheckboxChange}
                            />
                          </Col>
                          <Col md={4}>
                            <Form.Check
                              label="YouTube Promotion"
                              name="youtube"
                              checked={formData.additionalPlans?.youtube}
                              onChange={handleCheckboxChange}
                            />
                            <Form.Check
                              label="E-Mail Marketing"
                              name="emailMarketing"
                              checked={formData.additionalPlans?.emailMarketing}
                              onChange={handleCheckboxChange}
                            />
                          </Col>
                          <Col md={4}>
                            <Form.Check
                              label="Fb, Twitter, Instagram Ad's"
                              name="ads"
                              checked={formData.additionalPlans?.ads}
                              onChange={handleCheckboxChange}
                            />
                            <Form.Check
                              label="Mobile Application"
                              name="mobileApp"
                              checked={formData.additionalPlans?.mobileApp}
                              onChange={handleCheckboxChange}
                            />
                            <Form.Check
                              label="E-Commerce Website"
                              name="ecommerce"
                              checked={formData.additionalPlans?.ecommerce}
                              onChange={handleCheckboxChange}
                            />
                          </Col>
                        </Row>
                      </Col>
                    </Row>
                    <br />
                    <Row className="align-items-center mb-3 p-2 border rounded">
                      <Col md={1}>4</Col>
                      <Col md={2}>
                        <b>Number of Posts</b>
                      </Col>
                      <Col md={5}>
                        <Form.Check
                          inline
                          label="Limited"
                          name="post"
                          type="radio"
                          value="limited"
                          checked={formData.post === "limited"}
                          onChange={handleRadioChange}
                        />
                        <Form.Check
                          inline
                          label="Unlimited"
                          name="post"
                          type="radio"
                          value="unlimited"
                          checked={formData.post === "unlimited"}
                          onChange={handleRadioChange}
                        />
                      </Col>
                      <Col md={4}>
                        <Form.Control
                          type="text"
                          placeholder="No Of Posts"
                          name="noOfPosts"
                          value={formData.noOfPosts}
                          onChange={handleInputChange}
                        />
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>

                {/* Payment Details */}
                <Card className="mb-4">
                  <Card.Header as="h5">PAYMENT DETAILS</Card.Header>
                  <Card.Body>
                    <Row>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Actual amount
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="number"
                              name="actualAmount"
                              value={formData.actualAmount}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Amount in Rupees
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="text"
                              name="amountInRupees"
                              value={formData.amountInRupees}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            GST
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="number"
                              name="gst"
                              value={formData.gst}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Bank Name
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="text"
                              name="bankName"
                              value={formData.bankName}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Amount received
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="number"
                              name="amountReceived"
                              value={formData.amountReceived}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Row>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={6}>
                                Cheque Date
                              </Form.Label>
                              <Col sm={6}>
                                <Form.Control
                                  type="date"
                                  name="chequeDate"
                                  value={formData.chequeDate}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                          <Col md={6}>
                            <Form.Group as={Row} className="mb-3">
                              <Form.Label column sm={6}>
                                Cheque No
                              </Form.Label>
                              <Col sm={6}>
                                <Form.Control
                                  type="text"
                                  name="chequeNo"
                                  value={formData.chequeNo}
                                  onChange={handleInputChange}
                                />
                              </Col>
                            </Form.Group>
                          </Col>
                        </Row>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Payment Through
                          </Form.Label>
                          <Col sm={8} className="d-flex align-items-center">
                            <Form.Check
                              inline
                              label="By Cheque"
                              name="paymentThrough"
                              type="radio"
                              value="By Cheque"
                              checked={formData.paymentThrough === "By Cheque"}
                              onChange={handleRadioChange}
                            />
                            <Form.Check
                              inline
                              label="By Gpay"
                              name="paymentThrough"
                              type="radio"
                              value="By Gpay"
                              checked={formData.paymentThrough === "By Gpay"}
                              onChange={handleRadioChange}
                            />
                            <Form.Check
                              inline
                              label="By Upi"
                              name="paymentThrough"
                              type="radio"
                              value="By Upi"
                              checked={formData.paymentThrough === "By Upi"}
                              onChange={handleRadioChange}
                            />
                            <Form.Check
                              inline
                              label="Paypal"
                              name="paymentThrough"
                              type="radio"
                              value="Paypal"
                              checked={formData.paymentThrough === "Paypal"}
                              onChange={handleRadioChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group as={Row} className="mb-3">
                          <Form.Label column sm={4}>
                            Balance amount
                          </Form.Label>
                          <Col sm={8}>
                            <Form.Control
                              type="number"
                              name="balanceAmount"
                              value={formData.balanceAmount}
                              onChange={handleInputChange}
                            />
                          </Col>
                        </Form.Group>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>

                {/* Signature Section */}
                <Row className="mt-5">
                  <Col md={6} className="text-center">
                    <div
                      className="border mx-auto mb-2"
                      style={{ width: "250px", height: "100px" }}
                    >
                      {formData.customerSignature && (
                        <Image
                          src={formData.customerSignature}
                          alt="Customer Signature"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                          }}
                        />
                      )}
                    </div>
                    <Form.Control
                      type="file"
                      name="customerSignature"
                      onChange={handleFileChange}
                      accept="image/*"
                      className="mb-2"
                    />
                    <h5>Customer's Signature</h5>
                  </Col>
                  <Col md={6} className="text-center">
                    <div
                      className="border mx-auto mb-2"
                      style={{ width: "250px", height: "100px" }}
                    >
                      {formData.executiveSignature && (
                        <Image
                          src={formData.executiveSignature}
                          alt="Executive Signature"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                          }}
                        />
                      )}
                    </div>
                    <Form.Control
                      type="file"
                      name="executiveSignature"
                      onChange={handleFileChange}
                      accept="image/*"
                      className="mb-2"
                    />
                    <h5>Signature Executive</h5>
                  </Col>
                </Row>

                <div className="text-center mt-4">
                  <Button variant="primary" type="submit" size="lg" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit'}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Container>
      </div>
      <div className="text-center mt-3 mb-5 d-flex gap-3 justify-content-center">
        <Button variant="outline-secondary" onClick={() => setShowPreview(!showPreview)}>
          {showPreview ? 'Hide Preview' : 'Preview PDF Layout'}
        </Button>
        {/* Always show download for testing, or keep conditional if strict flow is needed. 
            For now, showing it helps user verify "Download" works too. */}
        <Button variant="success" onClick={handleDownloadPDF}>
          Download PDF
        </Button>
      </div>

      {/* Hidden Print Component - Toggle visibility for preview */}
      <div style={showPreview ?
        { position: 'relative', width: '900px', margin: '20px auto', border: '5px solid #333', zIndex: 1000 } :
        { position: 'fixed', left: -9999, top: 0, width: '900px', zIndex: -1 }
      }>
        <LeadFormPDFDesign ref={printRef} data={formData} />
      </div>
    </div>
  );
};

export default LeadForm;

export const LeadFormPDFDesign = React.forwardRef(({ data }, ref) => {
  console.log("Rendering LeadFormPDFDesign V5 - Restored Green Design with Fixes");

  const containerStyle = {
    width: '794px',
    minHeight: '1123px', // A4 height, but can grow
    padding: '30px 40px', // Slightly reduced top/bottom padding
    backgroundColor: '#eff5f1',
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    color: '#333',
    boxSizing: 'border-box',
    position: 'relative',
    margin: '0 auto',
    fontSize: '11.5px' // Slightly smaller base font
  };

  const cardStyle = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '20px 25px', // More compact padding
    marginBottom: '18px', // Reduced spacing between cards
    boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
    position: 'relative',
    border: '1px solid #e1e8e2'
  };

  const sectionTabStyle = {
    position: 'absolute',
    top: '-28px',
    left: '25px',
    backgroundColor: 'white',
    padding: '8px 25px',
    borderTopLeftRadius: '10px',
    borderTopRightRadius: '15px',
    fontWeight: '700',
    fontSize: '13px',
    color: '#444',
    boxShadow: '0 -2px 5px rgba(0,0,0,0.03)',
    letterSpacing: '0.5px'
  };

  // Improved row alignment
  const rowStyle = {
    display: 'flex',
    alignItems: 'flex-end', // Aligns text to the bottom (line)
    marginBottom: '15px', // Better vertical spacing
    width: '100%'
  };

  const labelStyle = {
    fontWeight: '700',
    color: '#444',
    marginRight: '10px',
    paddingBottom: '2px', // Fine adjustment
    whiteSpace: 'nowrap'
  };

  const dottedLineStyle = {
    flex: 1,
    borderBottom: '1px dotted #555', // Darker dotted line for better visibility
    minHeight: '1px',
    display: 'flex',
    alignItems: 'flex-end',
    paddingLeft: '10px',
    paddingBottom: '2px'
  };

  const DottedField = ({ label, value, labelWidth, minLabelWidth = '130px' }) => (
    <div style={rowStyle}>
      <div style={{ ...labelStyle, minWidth: labelWidth || minLabelWidth }}>{label}</div>
      <div style={dottedLineStyle}>
        <span style={{ fontWeight: '500', color: '#000', lineHeight: '1' }}>{value}</span>
      </div>
    </div>
  );

  const Checkbox = ({ label, checked }) => (
    <div style={{ display: 'flex', alignItems: 'center', marginRight: '15px', paddingBottom: '3px' }}>
      <div style={{
        width: '14px',
        height: '14px',
        border: '1.5px solid #444', // Bolder border
        borderRadius: '3px',
        marginRight: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white'
      }}>
        {checked && <div style={{ width: '8px', height: '8px', backgroundColor: '#2b5219', borderRadius: '1px' }}></div>}
      </div>
      <span style={{ fontSize: '11px', color: '#222', fontWeight: checked ? '700' : '500' }}>{label}</span>
    </div>
  );

  return (
    <div ref={ref} style={containerStyle}>
      {/* HEADER */}
      <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 35px' }}>
        <div style={{
          width: '85px', height: '85px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #a3f55b, #84cc16)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: '#1a4410', fontWeight: 'bold', border: '4px solid #befc84', boxShadow: '0 4px 10px rgba(163, 245, 91, 0.4)'
        }}>
          <span style={{ fontSize: '28px', lineHeight: '1' }}>JOTHI</span>
          <span style={{ fontSize: '9px' }}>SOFTWARE SOLUTIONS</span>
        </div>
        <div style={{ textAlign: 'left', flex: 1, paddingLeft: '35px' }}>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '26px', letterSpacing: '1px', color: '#222' }}>Jothi Software Solutions</h1>
          <p style={{ margin: '0', fontSize: '11px', color: '#666', lineHeight: '1.5' }}>
            Fourth Floor, No 624, Khivraj Building, Third Floor, Anna Salai,<br />
            Thousand Lights West, Chennai, Tamil Nadu 600006
          </p>
          <div style={{ marginTop: '10px', fontSize: '11px', display: 'flex', gap: '25px', fontWeight: '500' }}>
            <span style={{ display: 'flex', alignItems: 'center' }}>🌐 www.bnytechnologies.com</span>
            <span style={{ display: 'flex', alignItems: 'center' }}>✉️ info@bnytechnologies</span>
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '11px', color: '#555', borderLeft: '1px solid #eee', paddingLeft: '20px' }}>
          <div style={{ fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase' }}>Contact Support</div>
          <div style={{ marginBottom: '4px' }}>📞 +91 9941070555</div>
          <div>📞 +91 8667735575</div>
        </div>
      </div>

      <div style={{ textAlign: 'right', fontSize: '12px', paddingRight: '20px', marginBottom: '25px', color: '#555' }}>
        <span style={{ fontWeight: 'bold' }}>DATE:</span> <span style={{ borderBottom: '1px dotted #999', padding: '0 15px' }}>{data.date}</span>
      </div>

      {/* CUSTOMER DETAILS */}
      <div style={{ ...cardStyle, marginTop: '25px' }}>
        <div style={sectionTabStyle}>👤 CUSTOMER DETAILS</div>
        <div style={{ display: 'flex', gap: '40px' }}>
          <div style={{ flex: 1 }}>
            <DottedField label="Company Name :" value={data.companyName} />
            <DottedField label="Address :" value={data.address} />

            <div style={{ display: 'flex', gap: '30px' }}>
              <div style={{ flex: 1 }}>
                <DottedField label="Contact Person :" labelWidth="110px" value={data.contactPerson} />
              </div>
              <div style={{ width: '180px' }}>
                <DottedField label="Pin Code :" labelWidth="70px" value={data.pinCode} />
              </div>
            </div>

            <DottedField label="Mail Address :" value={data.mailAddress} />

            <div style={{ display: 'flex', gap: '30px' }}>
              <div style={{ flex: 1 }}>
                <DottedField label="Contact No :" labelWidth="110px" value={data.contactNo} />
              </div>
              <div style={{ flex: 1 }}>
                <DottedField label="GST NO :" labelWidth="70px" value={data.gstNo} />
              </div>
            </div>
          </div>

          {/* Profile Photo - Adjusted alignment */}
          <div style={{ width: '130px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{
              width: '120px', height: '120px', backgroundColor: '#f5f5f5', borderRadius: '12px',
              overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
            }}>
              {data.profileImage ? (
                <img src={data.profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ color: '#ccc', fontSize: '40px' }}>👤</div>
              )}
            </div>
            <div style={{ marginTop: '8px', fontWeight: 'bold', color: '#666', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Profile Photo</div>
          </div>
        </div>
      </div>

      {/* PROJECT DETAILS */}
      <div style={{ ...cardStyle, paddingTop: '35px' }}>
        <div style={sectionTabStyle}>🌍 PROJECT DETAILS</div>
        <table style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'separate', borderSpacing: '0' }}>
          <thead style={{ backgroundColor: '#f3fae8', color: '#2b5219' }}>
            <tr>
              <th style={{ padding: '8px', textAlign: 'center', width: '50px', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px' }}>SNO</th>
              <th style={{ padding: '8px', textAlign: 'left', borderTopRightRadius: '8px', borderBottomRightRadius: '8px', paddingLeft: '20px' }}>SUBSCRIPTION</th>
            </tr>
          </thead>
          <tbody>
            {/* ROW 1: WEBSITE */}
            <tr>
              <td style={{ verticalAlign: 'top', padding: '12px 0', textAlign: 'center' }}>
                <div style={{ background: '#d1e3c8', width: '20px', height: '20px', borderRadius: '50%', margin: '0 auto', lineHeight: '20px', fontSize: '10px', fontWeight: 'bold', color: '#333' }}>1</div>
              </td>
              <td style={{ padding: '10px 10px', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold', marginRight: '15px', minWidth: '70px' }}>WEBSITE</span>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <Checkbox label="Bronze" checked={data.websiteSubscription === 'bronze'} />
                    <Checkbox label="Silver" checked={data.websiteSubscription === 'silver'} />
                    <Checkbox label="Gold" checked={data.websiteSubscription === 'gold'} />
                    <Checkbox label="Platinum" checked={data.websiteSubscription === 'platinum'} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '30px' }}>
                  <div style={{ width: '180px' }}>
                    <DottedField label="No Pages :" labelWidth="70px" value={data.noOfPages} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <DottedField label="Domain Name :" labelWidth="90px" value={data.domainName} />
                  </div>
                </div>
              </td>
            </tr>

            {/* ROW 2: SEO */}
            <tr>
              <td style={{ verticalAlign: 'top', padding: '12px 0', textAlign: 'center' }}>
                <div style={{ background: '#d1e3c8', width: '20px', height: '20px', borderRadius: '50%', margin: '0 auto', lineHeight: '20px', fontSize: '10px', fontWeight: 'bold', color: '#333' }}>2</div>
              </td>
              <td style={{ padding: '10px 10px', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold', marginRight: '15px', minWidth: '70px' }}>SEO</span>
                  <Checkbox label="Limited" checked={data.seo === 'limited'} />
                  <Checkbox label="UnLimited" checked={data.seo === 'unlimited'} />
                  <div style={{ flex: 1, marginLeft: '15px' }}>
                    <DottedField label="No Of Keywords :" labelWidth="100px" value={data.noOfKeywords} />
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontWeight: 'bold', marginRight: '15px', minWidth: '70px' }}>POSTS</span>
                  <Checkbox label="Limited" checked={data.post === 'limited'} />
                  <Checkbox label="UnLimited" checked={data.post === 'unlimited'} />
                  <div style={{ flex: 1, marginLeft: '15px' }}>
                    <DottedField label="No Of Posts :" labelWidth="80px" value={data.noOfPosts} />
                  </div>
                </div>
              </td>
            </tr>

            {/* ROW 3: ADDITIONAL */}
            <tr>
              <td style={{ verticalAlign: 'top', padding: '12px 0', textAlign: 'center' }}>
                <div style={{ background: '#d1e3c8', width: '20px', height: '20px', borderRadius: '50%', margin: '0 auto', lineHeight: '20px', fontSize: '10px', fontWeight: 'bold', color: '#333' }}>3</div>
              </td>
              <td style={{ padding: '10px 10px' }}>
                <div style={{ fontWeight: 'bold', marginBottom: '10px', fontSize: '11px' }}>ADDITIONAL PLANS</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', rowGap: '12px' }}>
                  <Checkbox label="SEO / ASO" checked={data.additionalPlans?.aso} />
                  <Checkbox label="YouTube Promotion" checked={data.additionalPlans?.youtube} />
                  <Checkbox label="Fb, Twitter, Insta Ads" checked={data.additionalPlans?.ads} />
                  <Checkbox label="SMM" checked={data.additionalPlans?.smm} />
                  <Checkbox label="E-Mail Marketing" checked={data.additionalPlans?.emailMarketing} />
                  <Checkbox label="Mobile Application" checked={data.additionalPlans?.mobileApp} />
                  <Checkbox label="SMO" checked={data.additionalPlans?.smo} />
                  <Checkbox label="E-Commerce" checked={data.additionalPlans?.ecommerce} />
                  <Checkbox label="Dynamic Website" checked={data.additionalPlans?.dynamicWebsite} />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* PAYMENT DETAILS */}
      <div style={{ ...cardStyle, paddingTop: '25px', marginBottom: '10px' }}>
        <div style={sectionTabStyle}>💳 PAYMENT DETAILS</div>
        <div style={{ display: 'flex', gap: '30px' }}>
          <div style={{ flex: 1 }}>
            <DottedField label="Actual amount :" minLabelWidth="100px" value={data.actualAmount} />
            <DottedField label="GST :" minLabelWidth="100px" value={data.gst} />
            <DottedField label="Amount received :" minLabelWidth="100px" value={data.amountReceived} />
            <div style={{ marginTop: '10px' }}>
              <DottedField label="Balance amount :" minLabelWidth="100px" value={data.balanceAmount} />
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <DottedField label="Amount In Rupees :" labelWidth="110px" value={data.amountInRupees} />
            <DottedField label="Bank Name :" labelWidth="110px" value={data.bankName} />

            <div style={{ display: 'flex', gap: '15px', marginTop: '2px' }}>
              <div style={{ flex: 1 }}><DottedField label="Chq Date :" labelWidth="65px" value={data.chequeDate} /></div>
              <div style={{ flex: 1 }}><DottedField label="Chq No :" labelWidth="55px" value={data.chequeNo} /></div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#fafafa', borderRadius: '8px', display: 'flex', alignItems: 'center' }}>
          <span style={{ fontWeight: 'bold', marginRight: '15px' }}>Payment Through :</span>
          <div style={{ display: 'flex', gap: '20px' }}>
            <Checkbox label="By Cheque" checked={data.paymentThrough === 'By Cheque'} />
            <Checkbox label="By Gpay" checked={data.paymentThrough === 'By Gpay'} />
            <Checkbox label="By Upi" checked={data.paymentThrough === 'By Upi'} />
            <Checkbox label="PayPal" checked={data.paymentThrough === 'PayPal'} />
          </div>
        </div>
      </div>

      {/* FOOTER NOTES */}
      <div style={{ marginTop: '15px', display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
        <div style={{ flex: 1, fontSize: '9px', color: '#666', lineHeight: '1.4' }}>
          <div style={{ fontWeight: 'bold', color: '#444', marginBottom: '3px', fontSize: '9.5px' }}>TERMS & CONDITIONS :</div>
          <ul style={{ paddingLeft: '12px', margin: '0' }}>
            <li>This Is Application For Jothi Software Solutions Web Services.</li>
            <li>All Services Are For One Year Duration Only.</li>
            <li>Charges For Subsequent Years Shall Be As Per For The Present Rate.</li>
            <li>Work On Services Shall Commence Only After Clearance Of Payment.</li>
          </ul>
        </div>
        <div style={{ flex: 1, fontSize: '9px', color: '#666', lineHeight: '1.4' }}>
          <div style={{ fontWeight: 'bold', color: '#444', marginBottom: '3px', fontSize: '9.5px' }}>OFFICE USE :</div>
          <ul style={{ paddingLeft: '12px', margin: '0' }}>
            <li>Cheque / Draft To Be Made In Favour Of Bny Technologies</li>
            <li>Pan No : AKQPY8114R | GSTIN : 33AKQPY8114R1Z3</li>
            <li>All Disputes Are Subjected To Chennai Jurisdiction</li>
          </ul>
        </div>
      </div>

      {/* SIGNATURES */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '25px', padding: '0 40px', alignItems: 'flex-end' }}>
        <div style={{ textAlign: 'center', width: '180px' }}>
          <div style={{ height: '40px', display: 'flex', alignItems: 'end', justifyContent: 'center', marginBottom: '3px' }}>
            {data.customerSignature && <img src={data.customerSignature} alt="Sign" style={{ maxHeight: '40px', maxWidth: '100%' }} />}
          </div>
          <div style={{ borderTop: '1.2px solid #333', paddingTop: '4px', fontWeight: 'bold', fontSize: '10.5px' }}>Customer's Signature</div>
        </div>
        <div style={{ textAlign: 'center', width: '180px' }}>
          <div style={{ height: '40px', display: 'flex', alignItems: 'end', justifyContent: 'center', marginBottom: '3px' }}>
            {data.executiveSignature && <img src={data.executiveSignature} alt="Sign" style={{ maxHeight: '40px', maxWidth: '100%' }} />}
          </div>
          <div style={{ borderTop: '1.2px solid #333', paddingTop: '4px', fontWeight: 'bold', fontSize: '10.5px' }}>Signature Executive</div>
        </div>
      </div>

      <div style={{ textAlign: 'center', fontSize: '9px', fontWeight: 'bold', marginTop: '20px', color: '#999', letterSpacing: '0.5px' }}>
        Jothi Software Solutions - Project Form
      </div>
    </div>
  );
});
