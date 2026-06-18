import { useState, useCallback, useMemo } from 'react';

/**
 * useBulkSelection - Custom hook for managing multi-selection
 * @param {Array} items - Array of items to select from
 * @param {string} idKey - Key to use for identification (default: '_id')
 */
const useBulkSelection = (items = [], idKey = '_id') => {
    const [selectedIds, setSelectedIds] = useState([]);

    const toggleSelect = useCallback((id) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    }, []);

    const selectAll = useCallback(() => {
        if (selectedIds.length === items.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(items.map(item => item[idKey]));
        }
    }, [items, selectedIds.length, idKey]);

    const clearSelection = useCallback(() => {
        setSelectedIds([]);
    }, []);

    const isSelected = useCallback((id) => selectedIds.includes(id), [selectedIds]);

    const isAllSelected = useMemo(() =>
        items.length > 0 && selectedIds.length === items.length,
        [items.length, selectedIds.length]
    );

    const isIndeterminate = useMemo(() =>
        selectedIds.length > 0 && selectedIds.length < items.length,
        [selectedIds.length, items.length]
    );

    return {
        selectedIds,
        toggleSelect,
        selectAll,
        clearSelection,
        isSelected,
        isAllSelected,
        isIndeterminate,
        count: selectedIds.length
    };
};

export default useBulkSelection;
