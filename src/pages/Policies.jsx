import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api, label, num } from '../api.js';
import { Async, Empty, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';
import Ledger from '../components/Ledger.jsx';

const FREQ = ['NONE', 'MONTHLY', 'ANNUAL'];
const EXCESS = ['EXPIRE', 'ENCASH'];
const numOrNull = (x) => (x === '' || x === null || x === undefined ? null : Number(x));

export default function Policies() {
  const toast = useToast();
  const [modal, setModal] = useState(null); // {kind, row}
  const q = useLoad(() => api.get('/employee-leaves'));
  const emps = useLoad(() => api.get('/employees'));
  const types = useLoad(() => api.get('/leave-types'));
  const close = () => setModal(null);
  const done = (msg) => () => { toast(msg); q.reload(); };

  const renew = async (r) => {
    if (!window.confirm(`Renew ${r.leaveTypeName} for ${r.employeeName}? Carry-forward and excess rules will be applied.`)) return;
    try { await api.post(`/employee-leaves/${r.employeeLeaveId}/renew`); toast('Balance renewed'); q.reload(); }
    catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageHeader title="Policies & balances" subtitle="Each row is one employee's allowance for one paid leave type.">
        <button className="btn primary" onClick={() => setModal({ kind: 'create' })}><Plus size={16} /> Assign policy</button>
      </PageHeader>
      <Async q={q}>
        {(rows) => !rows.length ? <Empty>No balances assigned yet.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Employee</th><th>Leave type</th><th className="num">Balance</th><th className="num">Used</th><th className="num">Allocated</th><th>Renewal</th><th>Carry forward</th><th /></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.employeeLeaveId}>
                    <td className="strong">{r.employeeName}</td>
                    <td>{r.leaveTypeName}</td>
                    <td className="num strong">{num(r.leaveBalance)}</td>
                    <td className="num">{num(r.daysUsed)}</td>
                    <td className="num">{num(r.allocatedDays)}</td>
                    <td>{label(r.renewalFrequency)}</td>
                    <td className="dim">
                      {r.carryForwardAllowed ? `Up to ${num(r.carryForwardLimit)}` : 'No'}
                      {r.maximumBalance != null && <> · max {num(r.maximumBalance)} ({label(r.excessLeaveAction)})</>}
                    </td>
                    <td className="row-actions">
                      <button className="btn sm ghost" onClick={() => setModal({ kind: 'ledger', row: r })}>Ledger</button>
                      <button className="btn sm ghost" onClick={() => setModal({ kind: 'adjust', row: r })}>Adjust</button>
                      <button className="btn sm ghost" onClick={() => setModal({ kind: 'policy', row: r })}>Policy</button>
                      <button className="btn sm ghost" onClick={() => renew(r)}>Renew</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>

      {modal?.kind === 'ledger' && <Ledger balance={modal.row} onClose={close} />}
      {modal?.kind === 'adjust' && <Adjust row={modal.row} onClose={close} onDone={done('Balance adjusted')} />}
      {modal?.kind === 'policy' && <Policy row={modal.row} onClose={close} onDone={done('Policy updated')} />}
      {modal?.kind === 'create' && (
        <Create employees={emps.data || []} types={(types.data || []).filter((t) => t.isPaid)} onClose={close} onDone={done('Policy assigned')} />
      )}
    </>
  );
}

function Adjust({ row, onClose, onDone }) {
  const [v, bind] = useFields({ days: '' });
  return (
    <FormModal title={`Adjust · ${row.employeeName}`} submitLabel="Apply adjustment" onClose={onClose}
      onSubmit={async () => { await api.post(`/employee-leaves/${row.employeeLeaveId}/adjust`, { days: Number(v.days) }); onDone(); }}>
      <p className="muted tight">{row.leaveTypeName} — current balance <b>{num(row.leaveBalance)}</b> days</p>
      <Field label="Days to add or remove" hint="Use a negative number to remove days (e.g. -1.5).">
        <input type="number" step="0.5" {...bind('days')} required autoFocus />
      </Field>
    </FormModal>
  );
}

function PolicyFields({ v, bind, setV }) {
  return (
    <>
      <div className="grid2">
        <Field label="Allocated days"><input type="number" step="0.5" min="0.5" {...bind('allocatedDays')} required /></Field>
        <Field label="Renewal"><select {...bind('renewalFrequency')}>{FREQ.map((f) => <option key={f} value={f}>{label(f)}</option>)}</select></Field>
      </div>
      <label className="check">
        <input type="checkbox" checked={!!v.carryForwardAllowed} onChange={(e) => setV((p) => ({ ...p, carryForwardAllowed: e.target.checked }))} />
        Allow carry forward
      </label>
      <div className="grid2">
        <Field label="Carry-forward limit"><input type="number" step="0.5" min="0" {...bind('carryForwardLimit')} disabled={!v.carryForwardAllowed} placeholder="No limit" /></Field>
        <Field label="Maximum balance"><input type="number" step="0.5" min="0.5" {...bind('maximumBalance')} placeholder="No maximum" /></Field>
      </div>
      <Field label="Days above the maximum"><select {...bind('excessLeaveAction')}>{EXCESS.map((f) => <option key={f} value={f}>{label(f)}</option>)}</select></Field>
    </>
  );
}

function Policy({ row, onClose, onDone }) {
  const [v, bind, setV] = useFields({
    allocatedDays: row.allocatedDays, renewalFrequency: row.renewalFrequency, carryForwardAllowed: row.carryForwardAllowed,
    carryForwardLimit: row.carryForwardLimit ?? '', maximumBalance: row.maximumBalance ?? '', excessLeaveAction: row.excessLeaveAction,
  });
  const submit = async () => {
    await api.put(`/employee-leaves/${row.employeeLeaveId}/policy`, {
      allocatedDays: Number(v.allocatedDays), renewalFrequency: v.renewalFrequency,
      carryForwardAllowed: !!v.carryForwardAllowed,
      carryForwardLimit: v.carryForwardAllowed ? numOrNull(v.carryForwardLimit) : null,
      maximumBalance: numOrNull(v.maximumBalance), excessLeaveAction: v.excessLeaveAction,
    });
    onDone();
  };
  return (
    <FormModal title={`Policy · ${row.employeeName} · ${row.leaveTypeName}`} onClose={onClose} onSubmit={submit}>
      <p className="muted tight">Changing the policy does not change the current balance.</p>
      <PolicyFields v={v} bind={bind} setV={setV} />
    </FormModal>
  );
}

function Create({ employees, types, onClose, onDone }) {
  const [v, bind, setV] = useFields({
    employeeId: '', leaveTypeId: '', allocatedDays: 15, renewalFrequency: 'ANNUAL', carryForwardAllowed: false,
    carryForwardLimit: '', maximumBalance: '', excessLeaveAction: 'EXPIRE',
  });
  const submit = async () => {
    await api.post('/employee-leaves', {
      employeeId: Number(v.employeeId), leaveTypeId: Number(v.leaveTypeId),
      allocatedDays: numOrNull(v.allocatedDays), renewalFrequency: v.renewalFrequency,
      carryForwardAllowed: !!v.carryForwardAllowed,
      carryForwardLimit: v.carryForwardAllowed ? numOrNull(v.carryForwardLimit) : null,
      maximumBalance: numOrNull(v.maximumBalance), excessLeaveAction: v.excessLeaveAction,
    });
    onDone();
  };
  return (
    <FormModal title="Assign leave policy" submitLabel="Assign" onClose={onClose} onSubmit={submit} wide>
      <div className="grid2">
        <Field label="Employee">
          <select {...bind('employeeId')} required>
            <option value="">Select…</option>
            {employees.map((e) => <option key={e.empId} value={e.empId}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Leave type" hint="Only paid types can have a balance.">
          <select {...bind('leaveTypeId')} required>
            <option value="">Select…</option>
            {types.map((t) => <option key={t.leaveTypeId} value={t.leaveTypeId}>{t.leaveTypeName}</option>)}
          </select>
        </Field>
      </div>
      <PolicyFields v={v} bind={bind} setV={setV} />
    </FormModal>
  );
}
