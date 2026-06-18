import React from 'react';
import styled, { keyframes } from 'styled-components';

const shimmer = keyframes`
  0% {
    background-position: -1000px 0;
  }
  100% {
    background-position: 1000px 0;
  }
`;

const SkeletonTable = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const SkeletonRow = styled.tr`
  border-bottom: 1px solid #e2e8f0;
`;

const SkeletonHeader = styled.th`
  padding: 12px;
  text-align: left;
  background: #f8fafc;
`;

const SkeletonCell = styled.td`
  padding: 12px;
`;

const SkeletonBox = styled.div`
  height: ${props => props.$height || '16px'};
  width: ${props => props.$width || '100%'};
  background: linear-gradient(
    90deg,
    #f0f0f0 0%,
    #e0e0e0 20%,
    #f0f0f0 40%,
    #f0f0f0 100%
  );
  background-size: 1000px 100%;
  animation: ${shimmer} 1.5s infinite linear;
  border-radius: 4px;
`;

/**
 * TableSkeleton - Reusable skeleton loader for tables
 * @param {Object} props
 * @param {number} props.rows - Number of skeleton rows to display (default: 5)
 * @param {number} props.columns - Number of columns (default: 5)
 * @param {boolean} props.showHeader - Whether to show header row (default: true)
 * @param {Array<string>} props.columnWidths - Optional array of width percentages for each column
 */
function TableSkeleton({
    rows = 5,
    columns = 5,
    showHeader = true,
    columnWidths = []
}) {
    const getColumnWidth = (index) => {
        if (columnWidths[index]) return columnWidths[index];
        // Default varied widths for more realistic look
        const defaultWidths = ['15%', '20%', '25%', '15%', '25%'];
        return defaultWidths[index % defaultWidths.length];
    };

    return (
        <SkeletonTable className="table">
            {showHeader && (
                <thead>
                    <SkeletonRow>
                        {Array.from({ length: columns }).map((_, i) => (
                            <SkeletonHeader key={i}>
                                <SkeletonBox $height="20px" $width="80%" />
                            </SkeletonHeader>
                        ))}
                    </SkeletonRow>
                </thead>
            )}
            <tbody>
                {Array.from({ length: rows }).map((_, rowIndex) => (
                    <SkeletonRow key={rowIndex}>
                        {Array.from({ length: columns }).map((_, colIndex) => (
                            <SkeletonCell key={colIndex}>
                                <SkeletonBox $width={getColumnWidth(colIndex)} />
                            </SkeletonCell>
                        ))}
                    </SkeletonRow>
                ))}
            </tbody>
        </SkeletonTable>
    );
}

export default TableSkeleton;
