import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api.js';
import { Async, Badge, Empty, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';

export default function Accounts() {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const q = useLoad(() => api.get('/accounts'));
  const emps = useLoad(() => api.get('/employees'));

  const toggle = async (a) => {
    const next = a.accountStatus === 'ACTIVE' ? 'deactivate' : 'activate';
    if (next === 'deactivate' && !window.confirm(`Deactivate ${a.username}? They will be signed out immediately.`)) return;
    try { await api.put(`/accounts/${a.accountId}/${next}`); toast(`Account ${next}d`); q.reload(); }
    catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageHeader title="Accounts" subtitle="Who can sign in, and with which role.">
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} /> New account</button>
      </PageHeader>
      <Async q={q}>
        {(rows) => !rows.length ? <Empty>No accounts.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Username</th><th>Employee</th><th>Role</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.accountId}>
                    <td className="dim">{a.accountId}</td>
                    <td className="strong">{a.username}</td>
                    <td>{a.employeeName || <span className="dim">—</span>}</td>
                    <td><Badge value={a.role} /></td>
                    <td><Badge value={a.accountStatus} /></td>
                    <td className="row-actions">
                      <button className="btn sm ghost" onClick={() => toggle(a)}>{a.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      {creating && <Create employees={emps.data || []} onClose={() => setCreating(false)} onDone={() => { toast('Account created'); q.reload(); }} />}
    </>
  );
}

function Create({ employees, onClose, onDone }) {
  const [v, bind] = useFields({ role: 'EMPLOYEE', employeeId: '', username: '', password: '' });
  const submit = async () => {
    await api.post('/accounts', {
      employeeId: v.employeeId ? Number(v.employeeId) : null,
      username: v.username.trim(), password: v.password, role: v.role,
    });
    onDone();
  };
  return (
    <FormModal title="New account" submitLabel="Create account" onClose={onClose} onSubmit={submit}>
      <div className="grid2">
        <Field label="Role">
          <select {...bind('role')}><option>EMPLOYEE</option><option>MANAGER</option><option>ADMIN</option></select>
        </Field>
        <Field label="Employee" hint={v.role === 'ADMIN' ? 'Optional for admins — needed if they also apply for or approve leave.' : undefined}>
          <select {...bind('employeeId')} required={v.role !== 'ADMIN'}>
            <option value="">{v.role === 'ADMIN' ? 'None' : 'Select…'}</option>
            {employees.map((e) => <option key={e.empId} value={e.empId}>{e.name}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Username"><input {...bind('username')} required minLength="3" maxLength="50" autoComplete="off" /></Field>
      <Field label="Password" hint="At least 8 characters."><input type="password" {...bind('password')} required minLength="8" autoComplete="new-password" /></Field>
    </FormModal>
  );
}
