import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api.js';
import { Async, Empty, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';

export default function LeaveTypes() {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const q = useLoad(() => api.get('/leave-types'));
  return (
    <>
      <PageHeader title="Leave types" subtitle="Paid types carry a balance; unpaid types never touch one.">
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} /> New leave type</button>
      </PageHeader>
      <Async q={q}>
        {(rows) => !rows.length ? <Empty>No leave types yet.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Name</th><th>Kind</th></tr></thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.leaveTypeId}>
                    <td className="dim">{t.leaveTypeId}</td>
                    <td className="strong">{t.leaveTypeName}</td>
                    <td><span className={`badge ${t.isPaid ? 'green' : 'grey'}`}>{t.isPaid ? 'Paid' : 'Unpaid'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      {creating && <Create onClose={() => setCreating(false)} onDone={() => { toast('Leave type created'); q.reload(); }} />}
    </>
  );
}

function Create({ onClose, onDone }) {
  const [v, bind] = useFields({ leaveTypeName: '' });
  const [paid, setPaid] = useState(true);
  return (
    <FormModal title="New leave type" submitLabel="Create" onClose={onClose}
      onSubmit={async () => { await api.post('/leave-types', { leaveTypeName: v.leaveTypeName.trim(), isPaid: paid }); onDone(); }}>
      <Field label="Name"><input {...bind('leaveTypeName')} required maxLength="100" autoFocus placeholder="e.g. Sick Leave" /></Field>
      <label className="check"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Paid leave (uses a balance)</label>
    </FormModal>
  );
}
