import React from 'react';
import styled from 'styled-components';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.2s ease-out;

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const CallBox = styled.div`
  background: white;
  border-radius: 20px;
  padding: 30px;
  text-align: center;
  box-shadow: 0 20px 40px rgba(0,0,0,0.2);
  min-width: 300px;
  animation: slideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  display: flex;
  flex-direction: column;
  align-items: center;

  @keyframes slideUp {
    from { transform: translateY(50px) scale(0.9); opacity: 0; }
    to { transform: translateY(0) scale(1); opacity: 1; }
  }
`;

const CallerId = styled.h2`
  margin: 15px 0;
  color: #1e293b;
  font-weight: 700;
  font-size: 2rem;
`;

const RingingIndicator = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: #dcfce7; /* Light green background */
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  margin-bottom: 15px;
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: 50%;
    border: 2px solid #22c55e; /* Green border */
    animation: ringPulse 1.5s infinite ease-out;
  }

  @keyframes ringPulse {
    0% { transform: scale(0.8); opacity: 0.7; border-width: 2px; }
    50% { transform: scale(1.1); opacity: 0; border-width: 0px; }
    100% { transform: scale(0.8); opacity: 0.7; border-width: 2px; }
  }
`;

const SipIncomingCall = ({ incomingCall }) => {
  if (!incomingCall) return null;

  return (
    <Overlay>
      <CallBox>
        <RingingIndicator>
          🔔
        </RingingIndicator>
        <h5 className="text-muted mb-0">Calling...</h5>
        <CallerId>{incomingCall.callerId}</CallerId>
        {incomingCall.leadInfo && (
          <div className="mb-3">
            <h4 style={{ color: '#059669', marginBottom: '2px' }}>👤 {incomingCall.leadInfo.client}</h4>
            <p className="text-muted small">🏢 {incomingCall.leadInfo.companyName}</p>
          </div>
        )}
        <p className="text-muted mb-4">CloudConnect SIP</p>

        <div className="d-flex justify-content-center gap-3">
          <button
            className="btn btn-danger btn-lg px-4 rounded-pill shadow-sm"
            onClick={() => incomingCall.reject()}
            style={{ fontWeight: '600', color: '#000000' }}
          >
            ❌ Reject
          </button>
          <button
            className="btn btn-success btn-lg px-4 rounded-pill shadow-sm"
            onClick={() => incomingCall.accept()}
            style={{ fontWeight: '600', animation: 'buttonPulse 1.5s infinite', color: '#000000' }}
          >
            📞 Answer
          </button>
        </div>
      </CallBox>

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes buttonPulse {
          0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(34, 197, 94, 0); }
          100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
        }
      `}} />
    </Overlay>
  );
};

export default SipIncomingCall;
