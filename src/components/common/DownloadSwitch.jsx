import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

/**
 * DownloadSwitch - animated download button based on a checkbox switch.
 * Props:
 * - onClick: function to invoke when user triggers download
 * - loading: boolean to indicate a download is in progress
 * - disabled: boolean to disable interaction
 * - startLabel: string label before download (default: 'Download')
 * - endLabel: string label after download completes (default: 'Open')
 * - autoResetMs: number ms to auto-reset the animation (default: 4200)
 * - size: 'sm' | 'md' (default: 'md')
 * - variant: 'green' | 'indigo' (default: 'green')
 */
const DownloadSwitch = ({
  onClick,
  loading = false,
  disabled = false,
  startLabel = 'Download',
  endLabel = 'Open',
  autoResetMs = 4200,
  size = 'md',
  variant = 'green',
}) => {
  const [checked, setChecked] = useState(false);

  // When loading changes externally, reflect disabled state
  const isDisabled = disabled || loading;

  useEffect(() => {
    let t;
    if (checked) {
      // Auto reset after animation
      t = setTimeout(() => setChecked(false), autoResetMs + 200);
    }
    return () => t && clearTimeout(t);
  }, [checked, autoResetMs]);

  const handleToggle = async (e) => {
    e.preventDefault();
    if (isDisabled) return;
    setChecked(true);
    try {
      await onClick?.();
    } catch (err) {
      // If failed, reset earlier
      setTimeout(() => setChecked(false), 300);
    }
  };

  return (
    <StyledWrapper data-size={size} data-variant={variant}>
      <div className="container">
        <label className={`label ${isDisabled ? 'disabled' : ''}`} onClick={handleToggle}>
          <input type="checkbox" className="input" checked={checked || loading} onChange={() => {}} disabled={isDisabled} />
          <span className="circle">
            <svg className="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 19V5m0 14-4-4m4 4 4-4" />
            </svg>
            <div className="square" />
          </span>
          <p className="title">{loading ? 'Downloading...' : startLabel}</p>
          <p className="title">{endLabel}</p>
        </label>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  .container {
    padding: 0;
    margin: 0;
    box-sizing: border-box;
    font-family: Arial, Helvetica, sans-serif;
    display: inline-flex;
    justify-content: center;
    align-items: center;
  }

  .label {
    background-color: transparent;
    border: 2px solid var(--ring, #86efac);
    display: flex;
    align-items: center;
    border-radius: 50px;
    width: 160px;
    cursor: pointer;
    transition: all 0.4s ease;
    padding: 5px;
    position: relative;
    user-select: none;
    height: 48px;
  }

  .label.disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .label::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    right: 0;
    background-color: #fff;
    width: 8px;
    height: 8px;
    transition: all 0.4s ease;
    border-radius: 100%;
    margin: auto;
    opacity: 0;
    visibility: hidden;
  }

  .label .input {
    display: none;
  }

  .label .title {
    font-size: 13px;
    color: #0b1220;
    transition: all 0.4s ease;
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
    text-align: center;
    font-weight: 700;
    letter-spacing: 0.2px;
  }

  .label .title:last-child {
    opacity: 0;
    visibility: hidden;
  }

  .label .circle {
    height: 38px;
    width: 38px;
    border-radius: 50%;
    background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
    display: flex;
    justify-content: center;
    align-items: center;
    transition: all 0.4s ease;
    position: relative;
    box-shadow: 0 0 0 0 rgb(255, 255, 255);
    overflow: hidden;
  }

  .label .circle .icon {
    color: #fff;
    width: 24px;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    transition: all 0.4s ease;
  }

  .label .circle .square {
    aspect-ratio: 1;
    width: 15px;
    border-radius: 2px;
    background-color: #fff;
    opacity: 0;
    visibility: hidden;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    transition: all 0.4s ease;
  }

  .label .circle::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    background-color: rgba(20,83,45,0.25);
    width: 100%;
    height: 0;
    transition: all 0.4s ease;
  }

  /* Keep width stable; only change ring color on install */
  .label:has(.input:checked) {
    width: 160px;
    animation: installed 0.4s ease 3.5s forwards;
  }

  .label:has(.input:checked)::before {
    animation: rotate 3s ease-in-out 0.4s forwards;
  }

  .label .input:checked + .circle {
    animation:
      pulse 1s forwards,
      circleDelete 0.2s ease 3.5s forwards;
    rotate: 180deg;
  }

  .label .input:checked + .circle::before {
    animation: installing 3s ease-in-out forwards;
  }

  .label .input:checked + .circle .icon {
    opacity: 0;
    visibility: hidden;
  }

  .label .input:checked ~ .circle .square {
    opacity: 1;
    visibility: visible;
  }

  .label .input:checked ~ .title {
    opacity: 0;
    visibility: hidden;
  }

  .label .input:checked ~ .title:last-child {
    animation: showInstalledMessage 0.4s ease 3.5s forwards;
  }

  @keyframes pulse {
    0% {
      scale: 0.95;
      box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.7);
    }
    70% {
      scale: 1;
      box-shadow: 0 0 0 16px rgba(255, 255, 255, 0);
    }
    100% {
      scale: 0.95;
      box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);
    }
  }

  @keyframes installing {
    from {
      height: 0;
    }
    to {
      height: 100%;
    }
  }

  @keyframes rotate {
    0% {
      transform: rotate(-90deg) translate(27px) rotate(0);
      opacity: 1;
      visibility: visible;
    }
    99% {
      transform: rotate(270deg) translate(27px) rotate(270deg);
      opacity: 1;
      visibility: visible;
    }
    100% {
      opacity: 0;
      visibility: hidden;
    }
  }

  @keyframes installed {
    100% {
      width: 160px;
      border-color: #22c55e;
    }
  }

  @keyframes circleDelete {
    100% {
      opacity: 0;
      visibility: hidden;
    }
  }

  @keyframes showInstalledMessage {
    100% {
      opacity: 1;
      visibility: visible;
      right: 56px;
    }
  }

  /* Size variants */
  &[data-size='sm'] .label {
    height: 40px;
    width: 150px;
  }
  &[data-size='sm'] .label .circle { height: 34px; width: 34px; }
  &[data-size='sm'] .label .title { font-size: 12px; right: 14px; }

  /* Color variants */
  &[data-variant='indigo'] .label { border-color: rgb(91,91,240); }
  &[data-variant='indigo'] .label .circle { background: rgb(91,91,240); }
  &[data-variant='indigo'] .label .circle::before { background-color: #3333a8; }
`;

export default DownloadSwitch;
