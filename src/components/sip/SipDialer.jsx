import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

const SipDialerPanel = styled.div`
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.05);
  border: 1px solid #f1f5f9;
`;

const KeypadGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 20px 0;
`;

const KeyButton = styled.button`
  border: none;
  background: #f8fafc;
  color: #1e293b;
  font-size: 1.25rem;
  font-weight: 600;
  padding: 15px 0;
  border-radius: 12px;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    background: #e2e8f0;
    transform: translateY(-2px);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SipDialer = ({
    isRegistered,
    registrationStatus,
    activeCallStatus,
    makeCall,
    hangup,
    toggleMute,
    incomingCall,
    onNumberChange,
    externalNumber,
    transferCall
}) => {
    const [number, setNumber] = useState('');
    const [transferNumber, setTransferNumber] = useState('');
    const [isTransferring, setIsTransferring] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    const dialPadButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

    // Sync from parent if external number is provided (e.g. from Shuffle)
    useEffect(() => {
        if (externalNumber !== undefined && externalNumber !== null) {
            setNumber(externalNumber);
        }
    }, [externalNumber]);

    // Sync to parent when local number changes
    useEffect(() => {
        if (onNumberChange) {
            onNumberChange(number);
        }
    }, [number, onNumberChange]);

    // Call duration timer
    useEffect(() => {
        let interval;
        if (activeCallStatus === 'Connected') {
            interval = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
        } else {
            setCallDuration(0);
            setIsMuted(false); // Reset mute on hangup
        }
        return () => clearInterval(interval);
    }, [activeCallStatus]);

    const formatDuration = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const handleCall = () => {
        if (!number) return;
        makeCall(number);
    };

    const appendDigit = (digit) => {
        if (activeCallStatus) return;
        setNumber(prev => prev + digit);
    };

    const backspace = () => {
        if (activeCallStatus) return;
        setNumber(prev => prev.slice(0, -1));
    };

    const handleMuteToggle = () => {
        const newMuteState = !isMuted;
        setIsMuted(newMuteState);
        if (toggleMute) {
            toggleMute(newMuteState);
        }
    };

    const handleTransfer = async () => {
        if (!transferNumber || !activeCallStatus || !transferCall) return;
        setIsTransferring(true);
        try {
            await transferCall(transferNumber);
            setTransferNumber(''); // Clear on success
            alert('Call transferred successfully');
        } catch (err) {
            console.error('Transfer error UI:', err);
            alert('Failed to transfer call: ' + err.message);
        } finally {
            setIsTransferring(false);
        }
    };

    return (
        <>
            <SipDialerPanel>
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5 className="mb-0 fw-bold" style={{ color: '#000' }}>SIP Dialer</h5>
                    <span className={`badge rounded-pill ${isRegistered ? 'bg-success' : 'bg-danger'}`} style={{ color: '#000000', fontWeight: '700' }}>
                        {registrationStatus}
                    </span>
                </div>

                <div className="position-relative mb-4">
                    <input
                        type="text"
                        className="form-control form-control-lg border-0 bg-light fw-bold py-3"
                        placeholder="Enter number (e.g. 9843240703)"
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        style={{ fontSize: '1.5rem', borderRadius: '12px' }}
                        disabled={!!activeCallStatus}
                    />
                    {number && !activeCallStatus && (
                        <button
                            className="btn btn-link position-absolute end-0 top-50 translate-middle-y text-muted"
                            onClick={backspace}
                            style={{ textDecoration: 'none', paddingRight: '1rem' }}
                        >
                            ⌫
                        </button>
                    )}
                </div>

                <KeypadGrid>
                    {dialPadButtons.map((digit) => (
                        <KeyButton
                            key={digit}
                            onClick={() => appendDigit(digit)}
                            disabled={!!activeCallStatus}
                        >
                            {digit}
                        </KeyButton>
                    ))}
                </KeypadGrid>

                {!activeCallStatus ? (
                    <button
                        className="btn btn-success w-100 py-3 rounded-pill fw-bold shadow-sm"
                        onClick={handleCall}
                        disabled={!number}
                        style={{ color: '#000000' }}
                    >
                        📞 Call Now
                    </button>
                ) : (
                    <div className="text-center">
                        <div className={`mb-3 fw-bold ${activeCallStatus === 'Ended' ? 'text-danger' :
                            (activeCallStatus === 'Call Failed' || activeCallStatus?.startsWith('Call Failed')) ? 'text-danger' :
                                'text-primary animate-pulse'
                            }`}>
                            {(activeCallStatus === 'Call Failed' || activeCallStatus?.startsWith('Call Failed')) ? `❌ ${activeCallStatus}` : activeCallStatus}
                            {activeCallStatus === 'Connected' && ` (${formatDuration(callDuration)})`}
                        </div>

                        <div className="d-flex gap-2 mb-3">
                            {activeCallStatus === 'Connected' && (
                                <button
                                    className={`btn ${isMuted ? 'btn-danger' : 'btn-outline-secondary'} flex-grow-1 py-3 rounded-pill fw-bold shadow-sm`}
                                    onClick={handleMuteToggle}
                                    style={{ color: isMuted ? '#fff' : '#000' }}
                                >
                                    {isMuted ? '🔇 Muted' : '🎙️ Mute'}
                                </button>
                            )}

                            {activeCallStatus !== 'Ended' && (
                                <div className="d-flex gap-2 flex-grow-1">
                                    {incomingCall && activeCallStatus === 'Ringing' && (
                                        <button
                                            className="btn btn-success flex-grow-1 py-3 rounded-pill fw-bold shadow-sm"
                                            onClick={() => incomingCall.accept()}
                                            style={{ color: '#000000' }}
                                        >
                                            📞 Answer
                                        </button>
                                    )}
                                    <button
                                        className="btn btn-danger flex-grow-1 py-3 rounded-pill fw-bold shadow-sm"
                                        onClick={() => {
                                            if (incomingCall && activeCallStatus === 'Ringing') {
                                                incomingCall.reject();
                                            } else {
                                                hangup();
                                            }
                                        }}
                                        style={{ color: '#000000' }}
                                    >
                                        {incomingCall && activeCallStatus === 'Ringing' ? '❌ Reject' : '📴 End Call'}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Transfer Call Section */}
                        {activeCallStatus === 'Connected' && (
                            <div className="card bg-light border-0 p-3 mt-3 rounded-4 shadow-sm">
                                <h6 className="mb-2 text-start fw-bold text-secondary">Transfer Call</h6>
                                <div className="d-flex gap-2">
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Ext (e.g., 701)"
                                        value={transferNumber}
                                        onChange={(e) => setTransferNumber(e.target.value)}
                                        disabled={isTransferring}
                                    />
                                    <button
                                        className="btn btn-warning fw-bold px-4 rounded-pill"
                                        onClick={handleTransfer}
                                        disabled={!transferNumber || isTransferring}
                                        style={{ color: '#000' }}
                                    >
                                        {isTransferring ? '...' : 'Forward'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </SipDialerPanel >

            <style dangerouslySetInnerHTML={{
                __html: `
                .animate-pulse {
                    animation: pulse-blue 2s infinite;
                }
                @keyframes pulse-blue {
                    0% { opacity: 1; }
                    50% { opacity: 0.5; }
                    100% { opacity: 1; }
                }
            `}} />
        </>
    );
};

export default SipDialer;
