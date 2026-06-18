import React from 'react';
import './SkeletonLoader.css';

export const CardSkeleton = () => (
    <div className="card shadow-sm border-0 h-100">
        <div className="card-body">
            <div className="skeleton-line mb-2" style={{ width: '60%', height: '14px' }}></div>
            <div className="skeleton-line mb-2" style={{ width: '40%', height: '32px' }}></div>
            <div className="skeleton-line" style={{ width: '50%', height: '12px' }}></div>
        </div>
    </div>
);

export const TableSkeleton = ({ rows = 5, cols = 7 }) => (
    <div className="table-responsive">
        <table className="table">
            <thead>
                <tr>
                    {Array.from({ length: cols }).map((_, i) => (
                        <th key={i}>
                            <div className="skeleton-line" style={{ height: '20px' }}></div>
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {Array.from({ length: rows }).map((_, rowIdx) => (
                    <tr key={rowIdx}>
                        {Array.from({ length: cols }).map((_, colIdx) => (
                            <td key={colIdx}>
                                <div className="skeleton-line" style={{ height: '16px' }}></div>
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export const ChartSkeleton = () => (
    <div className="skeleton-chart">
        <div className="d-flex align-items-end justify-content-around" style={{ height: '300px', gap: '10px' }}>
            {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="skeleton-bar" style={{ height: `${Math.random() * 60 + 40}%`, flex: 1 }}></div>
            ))}
        </div>
    </div>
);

const SkeletonLoader = { CardSkeleton, TableSkeleton, ChartSkeleton };
export default SkeletonLoader;
