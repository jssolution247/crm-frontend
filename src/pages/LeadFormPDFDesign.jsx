import React from 'react';

const LeadFormPDFDesign = React.forwardRef(({ data }, ref) => {
    console.log("Rendering LeadFormPDFDesign V3 - Green Design");
    // A4 size in px at 96 DPI is approx 794x1123.
    // We'll use a fixed width container to ensure consistent layout for HTML2Canvas.

    const containerStyle = {
        width: '794px', // Standard A4 width at 96 DPI
        minHeight: '1123px', // Standard A4 height
        padding: '40px',
        backgroundColor: '#eff5f1',
        fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
        color: '#333',
        boxSizing: 'border-box',
        position: 'relative',
        margin: '0 auto' // Center in preview
    };

    const cardStyle = {
        backgroundColor: 'white',
        borderRadius: '15px',
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
        position: 'relative'
    };

    const sectionTabStyle = {
        position: 'absolute',
        top: '-25px',
        left: '20px',
        backgroundColor: 'white',
        padding: '8px 20px',
        borderTopLeftRadius: '10px',
        borderTopRightRadius: '15px', // Irregular shape tab
        fontWeight: 'bold',
        fontSize: '12px',
        color: '#555',
        boxShadow: '0 -2px 5px rgba(0,0,0,0.02)' // Subtle shadow
    };

    const rowStyle = {
        display: 'flex',
        alignItems: 'baseline', // Align dots with text baseline
        marginBottom: '8px',
        fontSize: '12px'
    };

    const labelStyle = {
        fontWeight: 'bold',
        minWidth: '120px',
        color: '#444'
    };

    const dottedLineStyle = {
        flex: 1,
        borderBottom: '1px dotted #999',
        marginLeft: '5px',
        minHeight: '16px',
        position: 'relative',
        top: '-3px' // Adjust for baseline
    };

    const valueStyle = {
        position: 'absolute',
        top: '-15px', // Move text slightly up to sit on line
        left: '0',
        width: '100%',
        // whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
    };

    const DottedField = ({ label, value, labelWidth = '120px' }) => (
        <div style={rowStyle}>
            <div style={{ ...labelStyle, minWidth: labelWidth }}>{label}</div>
            <div style={{ ...dottedLineStyle, borderBottom: '1px dotted #ccc' }}>
                <div style={{ position: 'relative', top: '2px', paddingLeft: '5px', fontWeight: '500' }}>{value}</div>
            </div>
        </div>
    );

    const Checkbox = ({ label, checked }) => (
        <div style={{ display: 'flex', alignItems: 'center', marginRight: '15px' }}>
            <div style={{
                width: '14px',
                height: '14px',
                border: '1px solid #777',
                borderRadius: '2px', // Slight rounded checkbox
                marginRight: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'white'
            }}>
                {checked && <div style={{ width: '8px', height: '8px', backgroundColor: '#555' }}></div>}
            </div>
            <span style={{ fontSize: '11px', color: '#444' }}>{label}</span>
        </div>
    );

    return (
        <div ref={ref} style={containerStyle}>

            {/* HEADER */}
            <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 30px' }}>
                {/* LOGO Circle */}
                <div style={{
                    width: '80px', height: '80px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #a3f55b, #84cc16)', // Green gradient
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    color: '#1a4410', fontWeight: 'bold', border: '3px solid #befc84', boxShadow: '0 4px 10px rgba(163, 245, 91, 0.4)'
                }}>
                    <span style={{ fontSize: '28px', lineHeight: '1' }}>JOTHI </span>
                    <span style={{ fontSize: '9px' }}>SOFTWARE SOLUTIONS</span>
                </div>

                {/* Company Text */}
                <div style={{ textAlign: 'left', flex: 1, paddingLeft: '30px' }}>
                    <h1 style={{ margin: '0 0 5px 0', fontSize: '24px', letterSpacing: '1px', color: '#222' }}>Jothi Software Solutions</h1>
                    <p style={{ margin: '0', fontSize: '10px', color: '#666', lineHeight: '1.4' }}>
                        Fourth Floor, No 624, Khivraj Building, Third Floor, Anna Salai, Thousand<br />
                        Lights West, Chennai, Tamil Nadu 600006
                    </p>
                    <div style={{ marginTop: '8px', fontSize: '11px', display: 'flex', gap: '20px', fontWeight: '500' }}>
                        <span>🌐 www.bnytechnologies.com</span>
                        <span>✉️ info@bnytechnologies</span>
                    </div>
                </div>

                {/* Contact Right */}
                <div style={{ textAlign: 'right', fontSize: '10px', color: '#555' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>CONTACT SUPPORT</div>
                    <div>📞 +91 9941070555</div>
                    <div>📞 +91 8667735575</div>
                </div>
            </div>

            <div style={{ textAlign: 'right', fontSize: '11px', paddingRight: '20px', marginBottom: '20px', color: '#666' }}>
                DATE: <span style={{ borderBottom: '1px dotted #999', padding: '0 10px' }}>{data.date}</span>
            </div>

            {/* CUSTOMER DETAILS */}
            <div style={{ ...cardStyle, marginTop: '20px' }}>
                <div style={sectionTabStyle}>👤 CUSTOMER DETAILS</div>

                <div style={{ display: 'flex', gap: '30px' }}>
                    <div style={{ flex: 1 }}>
                        <DottedField label="Company Name :" value={data.companyName} />
                        <DottedField label="Address :" value={data.address} />
                        <div style={{ textAlign: 'right', fontSize: '11px', marginTop: '5px' }}>
                            Pin Code : <span style={{ borderBottom: '1px dotted #999', padding: '0 5px' }}>{data.pinCode}</span>
                        </div>

                        <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
                            <div style={{ flex: 1 }}><DottedField label="Contact Person Mr / Mrs :" labelWidth="140px" value={data.contactPerson} /></div>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', marginTop: '5px' }}>
                            <div style={{ flex: 1 }}><DottedField label="Contact No :" labelWidth="140px" value={data.contactNo} /></div>
                        </div>

                        <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
                            <div style={{ flex: 1 }}><DottedField label="Mail Address:" value={data.mailAddress} /></div>
                            <div style={{ flex: 1 }}><DottedField label="GST NO :" value={data.gstNo} /></div>
                        </div>
                    </div>

                    {/* Profile Photo Box */}
                    <div style={{ width: '120px', textAlign: 'center' }}>
                        <div style={{
                            width: '120px', height: '120px', backgroundColor: '#ddd', borderRadius: '10px',
                            overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: '4px solid #fff', boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}>
                            {data.profileImage ? (
                                <img src={data.profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'white' }}></div> // Placeholder icon
                            )}
                        </div>
                        <div style={{ marginTop: '5px', fontWeight: 'bold', color: '#555' }}>Profile</div>
                    </div>
                </div>
            </div>

            {/* PROJECT DETAILS */}
            <div style={{ ...cardStyle, paddingTop: '30px' }}>
                <div style={sectionTabStyle}>🌍 PROJECT DETAILS</div>

                <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#f1f1f1', color: '#333', fontWeight: 'bold' }}>
                        <tr>
                            <th style={{ padding: '8px', textAlign: 'center', width: '50px', borderTopLeftRadius: '5px', borderBottomLeftRadius: '5px' }}>SNO</th>
                            <th style={{ padding: '8px', textAlign: 'left', borderTopRightRadius: '5px', borderBottomRightRadius: '5px' }}>SUBSCRIPTION</th>
                        </tr>
                    </thead>
                    <tbody>
                        {/* 1. WEBSITE */}
                        <tr style={{ borderBottom: '1px solid #eee' }}>
                            <td style={{ verticalAlign: 'top', padding: '15px 0', textAlign: 'center' }}><div style={{ background: '#ddd', width: '20px', height: '20px', borderRadius: '3px', margin: '0 auto', lineHeight: '20px' }}>1</div></td>
                            <td style={{ padding: '10px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '12px' }}>WEBSITE</div>
                                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '20px', marginBottom: '10px' }}>
                                    <Checkbox label="Bronze" checked={data.websiteSubscription === 'bronze'} />
                                    <Checkbox label="Silver" checked={data.websiteSubscription === 'silver'} />
                                    <Checkbox label="Gold" checked={data.websiteSubscription === 'gold'} />
                                    <Checkbox label="Platinum" checked={data.websiteSubscription === 'platinum'} />
                                </div>
                                <div style={{ display: 'flex', gap: '30px', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        <span style={{ width: '60px', fontWeight: 'bold' }}>No Pages</span>:
                                        <span style={{ borderBottom: '1px dotted #999', width: '80px', marginLeft: '5px', textAlign: 'center' }}>{data.noOfPages}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                                        <span style={{ width: '90px', fontWeight: 'bold' }}>Domain Name :</span>
                                        <span style={{ borderBottom: '1px dotted #999', flex: 1, marginLeft: '5px' }}>{data.domainName}</span>
                                    </div>
                                </div>
                            </td>
                        </tr>

                        {/* 2. SEO */}
                        <tr style={{ borderBottom: '1px solid #eee' }}>
                            <td style={{ verticalAlign: 'top', padding: '15px 0', textAlign: 'center' }}><div style={{ background: '#ddd', width: '20px', height: '20px', borderRadius: '3px', margin: '0 auto', lineHeight: '20px' }}>2</div></td>
                            <td style={{ padding: '10px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '12px' }}>SEO</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                    <Checkbox label="Limited" checked={data.seo === 'limited'} />
                                    <Checkbox label="UnLimited" checked={data.seo === 'unlimited'} />

                                    <div style={{ display: 'flex', alignItems: 'center', marginLeft: '30px', flex: 1 }}>
                                        <span style={{ fontWeight: 'bold', marginRight: '10px' }}>No Of Keywords :</span>
                                        <span style={{ borderBottom: '1px dotted #999', flex: 1 }}>{data.noOfKeywords}</span>
                                    </div>
                                </div>
                            </td>
                        </tr>

                        {/* 3. ADDITIONAL PLANS */}
                        <tr>
                            <td style={{ verticalAlign: 'top', padding: '15px 0', textAlign: 'center' }}><div style={{ background: '#ddd', width: '20px', height: '20px', borderRadius: '3px', margin: '0 auto', lineHeight: '20px' }}>3</div></td>
                            <td style={{ padding: '10px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '12px' }}>ADDITIONAL PLANS</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
                                    <Checkbox label="SEO" checked={data.additionalPlans?.aso} />
                                    <Checkbox label="You Tube Promotion" checked={data.additionalPlans?.youtube} />
                                    <Checkbox label="Fb, Twitter, Instagram Ad's" checked={data.additionalPlans?.ads} />

                                    <Checkbox label="SEM" checked={false} />
                                    <Checkbox label="E-Mail Marketing" checked={data.additionalPlans?.emailMarketing} />
                                    <Checkbox label="Mobile Application" checked={data.additionalPlans?.mobileApp} />

                                    <Checkbox label="SMO" checked={data.additionalPlans?.smo} />
                                    <Checkbox label="E-Commerce Website" checked={data.additionalPlans?.ecommerce} />
                                    <Checkbox label="Dynamic Website" checked={data.additionalPlans?.dynamicWebsite} />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* PAYMENT DETAILS */}
            <div style={{ ...cardStyle, paddingTop: '30px', marginBottom: '10px' }}>
                <div style={sectionTabStyle}>💳 PAYMENT DETAILS</div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
                    {/* Left Column */}
                    <div>
                        <DottedField label="Actual amount" value={data.actualAmount} />
                        <DottedField label="GST" value={data.gst} />
                        <DottedField label="Amount received" value={data.amountReceived} />
                    </div>
                    {/* Right Column */}
                    <div>
                        <DottedField label="Amount In Rupees" labelWidth="120px" value={data.amountInRupees} />
                        <DottedField label="Bank Name" labelWidth="120px" value={data.bankName} />
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', fontSize: '11px' }}>
                            <span style={{ fontWeight: 'bold', width: '80px' }}>Cheque Date :</span>
                            <span style={{ borderBottom: '1px dotted #999', width: '80px', textAlign: 'center' }}>{data.chequeDate}</span>
                            <span style={{ fontWeight: 'bold', width: '70px', paddingLeft: '10px' }}>Cheque No :</span>
                            <span style={{ borderBottom: '1px dotted #999', flex: 1 }}>{data.chequeNo}</span>
                        </div>
                    </div>
                </div>

                <div style={{ marginTop: '15px', display: 'flex', alignItems: 'center', fontSize: '12px' }}>
                    <span style={{ fontWeight: 'bold', width: '130px' }}>Payment Through :</span>
                    <div style={{ display: 'flex', gap: '20px' }}>
                        <Checkbox label="By Cheque" checked={data.paymentThrough === 'By Cheque'} />
                        <Checkbox label="By Gpay" checked={data.paymentThrough === 'By Gpay'} />
                        <Checkbox label="PayPal" checked={data.paymentThrough === 'PayPal'} />
                    </div>
                </div>

                <div style={{ marginTop: '15px' }}>
                    <DottedField label="Balance amount" value={data.balanceAmount} />
                </div>
            </div>

            {/* FOOTER NOTES */}
            <div style={{ fontSize: '9px', color: '#555', marginTop: '10px', display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold' }}>Note :</div>
                    <ul style={{ paddingLeft: '15px', marginTop: '5px', lineHeight: '1.6' }}>
                        <li>This Is Application For Jothi Software Solutions Web Services. An Order Will Be Done On Phone/Email Before Booking The Order.</li>
                        <li>All Services Are For One Year Duration Only, Unless Specified Otherwise.</li>
                        <li>Jothi Software Solutions Shall Not Be Liable For Any Claim/Damages Arising Out Of Content Posted On Your Server.</li>
                        <li>Charges For Subsequent Years Shall Be As Per For The Present Rate, Which May Be Higher Than Current Charges.</li>
                        <li>Work On Services Shall Commence Only After Clearance Of Cheque/Pay Order.</li>
                        <li>All Services Are Offered Without Any Performance Guarantee In Terms Of No. Queries, Confirmed Orders Etc...</li>
                        <li>Pursuant To The Signing Of The Invoice, I Hereby Allow Jothi Software Solutions To Make Commercial Calls To My Mobile Number & Organizations Contact Numbers. The Declaration With Hold Valid Even If I Choose To Get My Numbers Registered For NDNC Any Future Updates.</li>
                    </ul>
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold' }}>Note :</div>
                    <ul style={{ paddingLeft: '15px', marginTop: '5px', lineHeight: '1.6' }}>
                        <li>Cheque / Draft To Be Made In Favour Of Bny Technologies</li>
                        <li>Pan No : AKQPY8114R</li>
                        <li>GSTIN NO : 33AKQPY8114R1Z3</li>
                        <li>E & O.E</li>
                        <li>Kindly Refer Terms & Condition Overleaf</li>
                        <li>All Disputes Are Subjected To Chennai Jurisdiction</li>
                        <li>As Proposed In Budget</li>
                    </ul>
                </div>
            </div>

            {/* SIGNATURES */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px', padding: '0 20px', alignItems: 'flex-end' }}>
                <div style={{ textAlign: 'center', width: '180px' }}>
                    <div style={{ height: '40px', display: 'flex', alignItems: 'end', justifyContent: 'center' }}>
                        {data.customerSignature && <img src={data.customerSignature} alt="Sign" style={{ maxHeight: '40px' }} />}
                    </div>
                    <div style={{ borderTop: '1px solid #333', marginTop: '5px', paddingTop: '5px', fontWeight: 'bold', fontSize: '11px' }}>Customer's Signature</div>
                </div>
                <div style={{ textAlign: 'center', width: '180px' }}>
                    <div style={{ height: '40px', display: 'flex', alignItems: 'end', justifyContent: 'center' }}>
                        {data.executiveSignature && <img src={data.executiveSignature} alt="Sign" style={{ maxHeight: '40px' }} />}
                    </div>
                    <div style={{ borderTop: '1px solid #333', marginTop: '5px', paddingTop: '5px', fontWeight: 'bold', fontSize: '11px' }}>Signature Executive</div>
                </div>
            </div>

            <div style={{ textAlign: 'center', fontSize: '9px', fontWeight: 'bold', marginTop: '30px', color: '#444' }}>
                Note : SOFTWARE SOLUTIONS Is Committed To Deliver Only Services Printed In This Performa, Any Manual Alteration Need Prior Approval
            </div>

        </div>
    );
});

export default LeadFormPDFDesign;
