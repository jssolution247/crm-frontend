import React from 'react';
import styled from 'styled-components';

const PaginationNav = styled.nav`
  display: flex;
  justify-content: center;
  margin-top: 16px;
`;

const PaginationList = styled.ul`
  display: flex;
  list-style: none;
  padding: 0;
  margin: 0;
  gap: 6px;
`;

const PageItem = styled.li`
  &.disabled button {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const PageButton = styled.button`
  padding: 8px 14px;
  border: 1px solid rgba(163,230,53,0.35);
  border-radius: 8px;
  background: ${props => props.$active ? 'linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%)' : '#fff'};
  color: ${props => props.$active ? '#14532d' : '#475569'};
  font-weight: ${props => props.$active ? '700' : '600'};
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(132,204,22,0.2);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

const PageEllipsis = styled.span`
  padding: 8px 14px;
  color: #94a3b8;
`;

/**
 * BDMPagination - Reusable pagination component
 * @param {Object} props
 * @param {number} props.currentPage - Current active page (1-indexed)
 * @param {number} props.totalItems - Total number of items
 * @param {number} props.itemsPerPage - Number of items per page
 * @param {Function} props.onPageChange - Callback when page changes
 */
function BDMPagination({ currentPage, totalItems, itemsPerPage, onPageChange }) {
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    if (totalPages <= 1) return null;

    const getPageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) {
                    pages.push(i);
                }
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 2) {
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 3; i <= totalPages; i++) {
                    pages.push(i);
                }
            } else {
                pages.push(1);
                pages.push('...');
                for (let i = currentPage - 1; i <= currentPage + 1; i++) {
                    pages.push(i);
                }
                pages.push('...');
                pages.push(totalPages);
            }
        }

        return pages;
    };

    return (
        <PaginationNav>
            <PaginationList>
                <PageItem className={currentPage === 1 ? 'disabled' : ''}>
                    <PageButton
                        onClick={() => onPageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                    >
                        Previous
                    </PageButton>
                </PageItem>

                {getPageNumbers().map((page, index) => (
                    <PageItem
                        key={index}
                        className={page === currentPage ? 'active' : page === '...' ? 'disabled' : ''}
                    >
                        {page === '...' ? (
                            <PageEllipsis>...</PageEllipsis>
                        ) : (
                            <PageButton
                                $active={page === currentPage}
                                onClick={() => onPageChange(page)}
                            >
                                {page}
                            </PageButton>
                        )}
                    </PageItem>
                ))}

                <PageItem className={currentPage === totalPages ? 'disabled' : ''}>
                    <PageButton
                        onClick={() => onPageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                    >
                        Next
                    </PageButton>
                </PageItem>
            </PaginationList>
        </PaginationNav>
    );
}

export default BDMPagination;
