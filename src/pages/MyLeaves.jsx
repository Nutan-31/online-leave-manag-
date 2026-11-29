import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api, num } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';
import RequestTable from '../components/RequestTable.jsx';

export default function MyLeaves() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('ALL');
  const q = useLoad(() => api.get(`/leave-requests/employee/${user.employeeId}`), [user.employeeId]);
  const STATUS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLATION_PENDING', 'CANCELLED'];

  return (
    <>
      <PageHeader title="My leave" subtitle="Apply for time off and follow your requests.">
        <button className="btn primary" onClick={() => setOpen(true)}><Plus size={16} /> Apply for leave</button>
      </PageHeader>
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
            mode="mine" onChanged={q.reload}
          />
        )}
      </Async>
      {open && <ApplyModal onClose={() => setOpen(false)} onDone={q.reload} />}
    </>
  );
}

function ApplyModal({ onClose, onDone }) {
  const { user } = useAuth();
  const toast = useToast();
  const types = useLoad(() => api.get('/leave-types'));
  const balances = useLoad(() => api.get(`/employee-leaves/employee/${user.employeeId}`));
  const [v, bind] = useFields({ leaveTypeId: '', startDate: '', endDate: '', totalDays: '', reason: '' });

  const sel = balances.data?.find((b) => String(b.leaveTypeId) === String(v.leaveTypeId));
  const chosenType = types.data?.find((t) => String(t.leaveTypeId) === String(v.leaveTypeId));

  const submit = async () => {
    await api.post('/leave-requests', {
      employeeId: user.employeeId,
      leaveTypeId: Number(v.leaveTypeId),
      startDate: v.startDate,
      endDate: v.endDate || v.startDate,
      totalDays: v.totalDays ? Number(v.totalDays) : null,
      reason: v.reason.trim() || null,
    });
    toast('Leave request submitted');
    onDone();
  };

  return (
    <FormModal title="Apply for leave" submitLabel="Submit request" onClose={onClose} onSubmit={submit}>
      <Field label="Leave type" hint={sel ? `You have ${num(sel.leaveBalance)} days available` : chosenType && !chosenType.isPaid ? 'Unpaid leave does not use any balance' : undefined}>
        <select {...bind('leaveTypeId')} required>
          <option value="">Select a type…</option>
          {types.data?.map((t) => <option key={t.leaveTypeId} value={t.leaveTypeId}>{t.leaveTypeName}{t.isPaid ? '' : ' (unpaid)'}</option>)}
        </select>
      </Field>
      <div className="grid2">
        <Field label="From"><input type="date" {...bind('startDate')} required /></Field>
        <Field label="To"><input type="date" {...bind('endDate')} min={v.startDate} placeholder="Same day" /></Field>
      </div>
      <Field label="Days (optional)" hint="Leave empty to count all working days. Use 0.5 for a half day.">
        <input type="number" step="0.5" min="0.5" {...bind('totalDays')} placeholder="Automatic" />
      </Field>
      <Field label="Reason (optional)">
        <textarea rows="3" maxLength="500" {...bind('reason')} placeholder="Anything your manager should know" />
      </Field>
    </FormModal>
  );
}
