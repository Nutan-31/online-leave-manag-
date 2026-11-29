import { useState } from 'react';
import { api } from '../api.js';
import { Async, PageHeader, useLoad } from '../components/ui.jsx';
import RequestTable from '../components/RequestTable.jsx';

const STATUS = ['ALL', 'PENDING', 'CANCELLATION_PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

export default function AllRequests() {
  const [filter, setFilter] = useState('ALL');
  const q = useLoad(() => api.get('/leave-requests'));
  return (
    <>
      <PageHeader title="All requests" subtitle="Every leave request in the company." />
      <div className="chips">
        {STATUS.map((s) => (
          <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>
            {s === 'ALL' ? 'All' : s.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
          </button>
        ))}
      </div>
      <Async q={q}>
        {(rows) => (
          <RequestTable
            rows={rows.filter((r) => filter === 'ALL' || r.status === filter).sort((a, b) => b.requestId - a.requestId)}
            mode="review" showEmployee onChanged={q.reload}
          />
        )}
      </Async>
    </>
  );
}
