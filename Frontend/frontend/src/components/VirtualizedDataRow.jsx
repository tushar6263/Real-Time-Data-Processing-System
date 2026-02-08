import { memo } from 'react';

const formatTimestamp = (ts) => {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour12: false });
};

function VirtualizedDataRow({ record, style }) {
  const id = record?.record_id || record?.id || '—';
  return (
    <div style={style} className="data-row">
      <span className="col-id">{String(id).slice(0, 16)}</span>
      <span className="col-time">{record?.timestamp ? formatTimestamp(record.timestamp) : '—'}</span>
      <span className="col-metric">{record?.metric ?? '—'}</span>
      <span className="col-source">{record?.source ?? '—'}</span>
      <span className="col-value">{record?.value != null ? Number(record.value).toFixed(2) : '—'}</span>
    </div>
  );
}

export default memo(VirtualizedDataRow);
