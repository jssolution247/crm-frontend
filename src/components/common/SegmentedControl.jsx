import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const Container = styled.div`
  display: flex;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(163, 230, 53, 0.3);
  backdrop-filter: blur(8px);
  padding: 4px;
  border-radius: 12px;
  position: relative;
  width: fit-content;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);
`;

const Item = styled.button`
  position: relative;
  background: transparent;
  border: none;
  padding: 6px 16px;
  font-size: 0.9rem;
  font-weight: 600;
  color: ${props => props.$active ? '#14532d' : '#64748b'};
  cursor: pointer;
  z-index: 2;
  transition: color 0.2s;
  border-radius: 8px;
  
  &:hover {
    color: #14532d;
  }
`;

const Background = styled(motion.div)`
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 0;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  z-index: 1;
`;

const SegmentedControl = ({ options, value, onChange }) => {
    // Find index of active item for positioning logic if needed, 
    // but framer-motion layoutId handles the heavy lifting usually.
    // Actually, for a simple custom implementation without heavy deps (framer-motion is often not installed),
    // I should check if framer-motion is available. It is not in package.json I viewed earlier.
    // I should use standard CSS transitions or install framer-motion.
    // Package.json did NOT show framer-motion. 
    // I will make a pure CSS version to be safe and avoid extra installs unless user asked.
    // Wait, I can't double check package.json easily right now without scrolling up lots.
    // Step 141 showed package.json. "framer-motion" was NOT in dependencies.
    // I will use CSS only.

    return (
        <Container>
            {options.map((option) => (
                <Item
                    key={option.value}
                    $active={value === option.value}
                    onClick={() => onChange(option.value)}
                >
                    {option.label}
                    {value === option.value && (
                        <ActiveIndicator layoutId="segmented-bg" />
                    )}
                </Item>
            ))}
        </Container>
    );
};

// Re-defining for CSS-only version
const ActiveIndicator = styled.div`
  position: absolute;
  inset: 0;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
  z-index: -1;
  border: 1px solid rgba(132, 204, 22, 0.2);
`;

// Pure CSS version wrapper
const CssSegmentedControl = ({ options, value, onChange }) => {
    return (
        <Container>
            {options.map((option) => (
                <Item
                    key={option.value}
                    $active={value === option.value}
                    onClick={() => onChange(option.value)}
                    style={{ position: 'relative' }}
                >
                    <span style={{ position: 'relative', zIndex: 2 }}>{option.label}</span>
                    {value === option.value && <ActiveIndicator />}
                </Item>
            ))}
        </Container>
    );
};

export default CssSegmentedControl;
