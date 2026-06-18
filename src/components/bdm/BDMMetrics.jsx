import React from 'react';
import styled from 'styled-components';

const MetricCardWrap = styled.div`
  position: relative;
  border-radius: 20px;
  padding: 18px 18px;
  border: 1px solid rgba(163,230,53,0.35);
  box-shadow: 0 14px 30px rgba(15,23,42,0.18);
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 120px;
  overflow: hidden;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
  background: ${p => {
        switch (p.$variant) {
            case 'total':
                return 'linear-gradient(135deg, #a3e635, #d9f99d)';
            case 'signed':
                return 'linear-gradient(135deg, #fb923c, #fed7aa)';
            case 'met':
                return 'linear-gradient(135deg, #9ca3af, #e5e7eb)';
            case 'pending':
                return 'linear-gradient(135deg, #f97373, #fecaca)';
            case 'followups':
                return 'linear-gradient(135deg, #a855f7, #ddd6fe)';
            case 'pendingAmount':
                return 'linear-gradient(135deg, #a16207, #fed7aa)';
            case 'netSales':
                return 'linear-gradient(135deg, #22c55e, #bbf7d0)';
            case 'totalValue':
                return 'linear-gradient(135deg, #38bdf8, #bae6fd)';
            default:
                return '#ffffff';
        }
    }};

  &::before {
    content: '';
    position: absolute;
    inset: 40% -35% -35% auto;
    background-image:
      radial-gradient(circle at 0 0, rgba(255,255,255,0.6) 0, rgba(255,255,255,0.6) 2px, transparent 2px);
    background-size: 10px 10px;
    opacity: 0.7;
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 18px 40px rgba(15,23,42,0.24);
  }
`;

const MetricLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const MetricTitle = styled.div`
  color: #475569;
  font-weight: 700;
  font-size: 0.9rem;
`;

const MetricValue = styled.div`
  color: #0b1220;
  font-size: 1.0rem;
  font-weight: 800;
  letter-spacing: -0.5px;
`;

const TrendRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const TrendBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  color: ${p => (p.$negative ? '#ef4444' : '#16a34a')};
  background: ${p => (p.$negative ? 'rgba(239,68,68,0.08)' : 'rgba(22,163,74,0.08)')};
`;

const Illustration = styled.div`
  width: 96px;
  height: 96px;
  border-radius: 999px;
  background: radial-gradient(90px 90px at 60% 40%, #eaffd6 0%, #e2f8d0 60%, #ffffff 100%);
  display: grid;
  place-items: center;
  color: #16a34a;
  font-size: 36px;
`;

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  @media (min-width: 992px) { grid-template-columns: repeat(4, 1fr); }
`;

/**
 * BDMMetrics - Displays statistics cards for BDM appointments
 * @param {Object} props
 * @param {Object} props.stats - Statistics object containing counts and values
 * @param {Object} props.prevStats - Previous period statistics for trend comparison
 * @param {Function} props.formatINR - Function to format numbers as Indian Rupees
 * @param {Function} props.pctChange - Function to calculate percentage change
 */
function BDMMetrics({ stats, prevStats, formatINR, pctChange }) {
    const renderTrend = (current, previous) => {
        const change = pctChange(current, previous);
        if (change === null) return null;

        const isNegative = change < 0;
        return (
            <TrendBadge $negative={isNegative}>
                {isNegative ? '↓' : '↑'} {Math.abs(change)}%
            </TrendBadge>
        );
    };

    return (
        <StatGrid>
            {/* Total Appointments */}
            <MetricCardWrap $variant="total">
                <MetricLeft>
                    <MetricTitle>Total Appointments</MetricTitle>
                    <MetricValue>{stats.total}</MetricValue>
                    <TrendRow>
                        {renderTrend(stats.total, prevStats.total)}
                    </TrendRow>
                </MetricLeft>
                <Illustration>📅</Illustration>
            </MetricCardWrap>

            {/* Signed Contracts */}
            <MetricCardWrap $variant="signed">
                <MetricLeft>
                    <MetricTitle>Signed Contracts</MetricTitle>
                    <MetricValue>{stats.signed}</MetricValue>
                    <TrendRow>
                        {renderTrend(stats.signed, prevStats.signed)}
                    </TrendRow>
                </MetricLeft>
                <Illustration>✍️</Illustration>
            </MetricCardWrap>

            {/* Met Clients */}
            <MetricCardWrap $variant="met">
                <MetricLeft>
                    <MetricTitle>Met Clients</MetricTitle>
                    <MetricValue>{stats.met}</MetricValue>
                    <TrendRow>
                        {renderTrend(stats.met, prevStats.met)}
                    </TrendRow>
                </MetricLeft>
                <Illustration>🤝</Illustration>
            </MetricCardWrap>

            {/* Pending Clearances */}
            <MetricCardWrap $variant="pending">
                <MetricLeft>
                    <MetricTitle>Pending Clearances</MetricTitle>
                    <MetricValue>{stats.pending}</MetricValue>
                    <TrendRow>
                        {renderTrend(stats.pending, prevStats.pending)}
                    </TrendRow>
                </MetricLeft>
                <Illustration>⏳</Illustration>
            </MetricCardWrap>

            {/* Follow-ups */}
            <MetricCardWrap $variant="followups">
                <MetricLeft>
                    <MetricTitle>Follow-ups</MetricTitle>
                    <MetricValue>{stats.follow}</MetricValue>
                </MetricLeft>
                <Illustration>📞</Illustration>
            </MetricCardWrap>

            {/* Pending Amount */}
            <MetricCardWrap $variant="pendingAmount">
                <MetricLeft>
                    <MetricTitle>Pending Amount</MetricTitle>
                    <MetricValue>{formatINR(stats.pendingAmount)}</MetricValue>
                </MetricLeft>
                <Illustration>💰</Illustration>
            </MetricCardWrap>

            {/* Net Sales */}
            <MetricCardWrap $variant="netSales">
                <MetricLeft>
                    <MetricTitle>Net Sales</MetricTitle>
                    <MetricValue>{formatINR(stats.sales)}</MetricValue>
                </MetricLeft>
                <Illustration>💵</Illustration>
            </MetricCardWrap>

            {/* Total Value */}
            <MetricCardWrap $variant="totalValue">
                <MetricLeft>
                    <MetricTitle>Total Value</MetricTitle>
                    <MetricValue>{formatINR(stats.totalValue)}</MetricValue>
                </MetricLeft>
                <Illustration>📊</Illustration>
            </MetricCardWrap>
        </StatGrid>
    );
}

export default BDMMetrics;
