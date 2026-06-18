import React from 'react';
import styled from 'styled-components';
import { Button, Dropdown } from 'react-bootstrap';

const ActionBar = styled.div`
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border: 1px solid rgba(132, 204, 22, 0.3);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  padding: 12px 24px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 1050;
  animation: slideUp 0.3s ease-out;

  @keyframes slideUp {
    from { transform: translate(-50%, 100%); opacity: 0; }
    to { transform: translate(-50%, 0); opacity: 1; }
  }
`;

const Count = styled.div`
  font-weight: 700;
  color: #14532d;
  padding-right: 16px;
  border-right: 1px solid #e5e7eb;
`;

const ActionButton = styled(Button)`
  border-radius: 999px;
  font-weight: 600;
  padding: 6px 16px;
  font-size: 0.9rem;
`;

const BulkActionBar = ({
    count,
    onClear,
    actions = [], // { label, variant, onClick, icon, dropdownItems }
}) => {
    if (count === 0) return null;

    return (
        <ActionBar>
            <Count>{count} selected</Count>

            {actions.map((action, idx) => (
                action.dropdownItems ? (
                    <Dropdown key={idx}>
                        <Dropdown.Toggle as={ActionButton} variant={action.variant || "outline-secondary"}>
                            {action.icon && <i className={`${action.icon} me-2`}></i>}
                            {action.label}
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                            {action.dropdownItems.map((item, iidx) => (
                                <Dropdown.Item key={iidx} onClick={item.onClick}>
                                    {item.label}
                                </Dropdown.Item>
                            ))}
                        </Dropdown.Menu>
                    </Dropdown>
                ) : (
                    <ActionButton
                        key={idx}
                        variant={action.variant || "primary"}
                        onClick={action.onClick}
                    >
                        {action.icon && <i className={`${action.icon} me-2`}></i>}
                        {action.label}
                    </ActionButton>
                )
            ))}

            <Button variant="link" className="text-muted p-0 ms-2" onClick={onClear}>
                Cancel
            </Button>
        </ActionBar>
    );
};

export default BulkActionBar;
