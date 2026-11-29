import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api.js';
import { Async, Empty, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';

export default function Departments() {
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(null);
  const q = useLoad(() => api.get('/departments'));
  const emps = useLoad(() => api.get('/employees'));

  return (
    <>
      <PageHeader title="Departments" subtitle="Organise your company and name a head for each department.">
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} /> New department</button>
      </PageHeader>
      <Async q={q}>
        {(rows) => !rows.length ? <Empty>No departments yet — create the first one.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Department</th><th>Department manager</th><th /></tr></thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.departmentId}>
                    <td className="dim">{d.departmentId}</td>
                    <td className="strong">{d.departmentName}</td>
                    <td>{d.departmentManagerName || <span className="dim">Not assigned</span>}</td>
                    <td className="row-actions"><button className="btn sm ghost" onClick={() => setManaging(d)}>Set manager</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      {creating && <CreateDept onClose={() => setCreating(false)} onDone={() => { toast('Department created'); q.reload(); }} />}
      {managing && (
        <SetManager dept={managing} employees={emps.data || []} onClose={() => setManaging(null)}
          onDone={() => { toast('Department manager updated'); q.reload(); }} />
      )}
    </>
  );
}

function CreateDept({ onClose, onDone }) {
  const [v, bind] = useFields({ departmentName: '' });
  return (
    <FormModal title="New department" submitLabel="Create" onClose={onClose}
      onSubmit={async () => { await api.post('/departments', { departmentName: v.departmentName.trim() }); onDone(); }}>
      <Field label="Department name"><input {...bind('departmentName')} required maxLength="100" autoFocus /></Field>
    </FormModal>
  );
}

function SetManager({ dept, employees, onClose, onDone }) {
  const [id, setId] = useState(dept.departmentManagerId || '');
  const members = employees.filter((e) => e.departmentId === dept.departmentId);
  return (
    <FormModal title={`Manager · ${dept.departmentName}`} onClose={onClose}
      onSubmit={async () => { await api.put(`/departments/${dept.departmentId}/manager/${id}`); onDone(); }}>
      <Field label="Department manager" hint="Only employees of this department can be chosen.">
        <select value={id} onChange={(e) => setId(e.target.value)} required>
          <option value="">Select…</option>
          {members.map((e) => <option key={e.empId} value={e.empId}>{e.name} — {e.designation}</option>)}
        </select>
      </Field>
      {members.length === 0 && <div className="form-error flush">This department has no employees yet.</div>}
    </FormModal>
  );
}
