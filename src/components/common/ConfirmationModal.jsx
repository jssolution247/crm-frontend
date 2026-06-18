import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const StyledModal = styled(Modal)`
  .modal-content {
    border-radius: 16px;
    border: 1px solid rgba(163,230,53,0.3);
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  }
  
  .modal-header {
    border-bottom: 1px solid rgba(163,230,53,0.1);
    background: linear-gradient(to right, rgba(236,252,203,0.5), transparent);
    border-radius: 16px 16px 0 0;
  }

  .modal-footer {
    border-top: 1px solid rgba(163,230,53,0.1);
  }
`;

const ConfirmationModal = ({ show, onClose, onConfirm, title, message, confirmText = "Confirm", confirmVariant = "danger" }) => {
  return (
    <StyledModal show={show} onHide={onClose} centered size="sm">
      <Modal.Header closeButton>
        <Modal.Title style={{ fontSize: '1.1rem', color: '#14532d', fontWeight: 700 }}>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="mb-0 text-muted" style={{ fontSize: '0.95rem' }}>{message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="light" onClick={onClose} size="sm">
          Cancel
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm} size="sm" style={{ color: '#000000', fontWeight: '700' }}>
          {confirmText}
        </Button>
      </Modal.Footer>
    </StyledModal>
  );
};

export default ConfirmationModal;
