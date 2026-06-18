import React, { useState, useEffect } from 'react';
import { sipService } from '../../services/sip/sipService';
import { Card, Button, Badge } from 'react-bootstrap';

const SipDebugger = () => {
    const [logs, setLogs] = useState([]);
    
    useEffect(() => {
        // Intercept SIP.js logger if available
        if (sipService.userAgent && sipService.userAgent.logger) {
            const origLog = sipService.userAgent.logger.log.bind(sipService.userAgent.logger);
            sipService.userAgent.logger.log = (...args) => {
                origLog(...args);
                
                // SIP.js logger passes a single string; safely extract it
                const message = String(args[0] ?? args[1] ?? '');
                // Only capture SIP messages (not every debug line)
                if (message.includes('SIP/2.0') || message.includes('ws') || message.includes('INVITE') || message.includes('REGISTER')) {
                    setLogs(prev => {
                        const newLogs = [...prev, { time: new Date().toLocaleTimeString(), msg: message }];
                        return newLogs.slice(-20); // Keep last 20 messages
                    });
                }
            };
        }
        
        return () => {
            // Cleanup not strictly necessary for this debug tool if it stays mounted
        };
    }, []);

    if (!sipService.userAgent) return <div className="p-3 text-muted small">SIP not connected yet. Waiting to initialize debugger...</div>;

    return (
        <Card className="mt-4 border-warning shadow-sm">
            <Card.Header className="bg-warning text-dark fw-bold d-flex justify-content-between align-items-center">
                <span><i className="bi bi-bug me-2"></i>SIP Live Traffic Debugger</span>
                <Button variant="outline-dark" size="sm" onClick={() => setLogs([])}>Clear</Button>
            </Card.Header>
            <Card.Body className="p-0 bg-dark" style={{ height: '300px', overflowY: 'auto' }}>
                {logs.length === 0 ? (
                    <div className="p-3 text-secondary text-center">No SIP traffic recorded yet. Try making or receiving a call.</div>
                ) : (
                    <pre className="p-3 mb-0 text-success" style={{ fontSize: '11px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                        {logs.map((l, i) => (
                            <div key={i} className="mb-2 border-bottom border-secondary pb-1">
                                <span className="text-warning">[{l.time}]</span><br/>
                                {l.msg}
                            </div>
                        ))}
                    </pre>
                )}
            </Card.Body>
        </Card>
    );
};

export default SipDebugger;
