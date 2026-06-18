import React from 'react';
import styled from 'styled-components';
import SipDebugger from './SipDebugger';

const SipSettingsPanel = styled.div`
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(132, 204, 22, 0.3);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(132, 204, 22, 0.1);
`;

const StatusIndicator = styled.div`
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: ${props => props.$registered ? '#22c55e' : '#ef4444'};
  margin-right: 8px;
`;

const SipSettings = ({ isRegistered, registrationStatus, extension, onResetRegistrations }) => {
    return (
        <SipSettingsPanel>
            <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0" style={{ color: '#000' }}>
                    <StatusIndicator $registered={isRegistered} />
                    SIP Connection: {registrationStatus}
                </h5>
                {extension && (
                    <span className="badge border" style={{ color: '#000', backgroundColor: '#f8fafc', fontSize: '0.9rem' }}>
                        Ext: {extension}
                    </span>
                )}
            </div>
            {onResetRegistrations && (
                <button
                    className="btn btn-outline-warning btn-sm mt-3"
                    onClick={onResetRegistrations}
                >
                    Reset SIP Registrations
                </button>
            )}
            <SipDebugger />
        </SipSettingsPanel>
    );
};

export default SipSettings;
