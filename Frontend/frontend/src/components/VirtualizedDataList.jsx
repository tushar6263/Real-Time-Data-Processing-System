/**
 * VirtualizedDataList - Renders 5000+ records efficiently
 * Uses @tanstack/react-virtual for windowing - only visible rows are rendered
 */

import { useRef, useCallback } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { memo } from 'react';
import VirtualizedDataRow from './VirtualizedDataRow';

const ROW_HEIGHT = 36;

function VirtualizedDataList({ records, height = 500 }) {
  const parentRef = useRef(null);

  const virtualizer = useVirtualizer({
    count: records.length,
    getScrollElement: useCallback(() => parentRef.current, []),
    estimateSize: useCallback(() => ROW_HEIGHT, []),
    overscan: 10
  });

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div
      ref={parentRef}
      className="virtual-list-container"
      style={{ height, overflow: 'auto' }}
    >
      <div
        className="virtual-list-inner"
        style={{
          height: virtualizer.getTotalSize(),
          width: '100%',
          position: 'relative'
        }}
      >
        {virtualItems.map((virtualRow) => (
          <VirtualizedDataRow
            key={records[virtualRow.index]?.id ?? records[virtualRow.index]?.record_id ?? virtualRow.index}
            record={records[virtualRow.index]}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default memo(VirtualizedDataList);
