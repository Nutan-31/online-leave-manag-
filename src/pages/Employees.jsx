import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api, fmtDate } from '../api.js';
import { Async, Empty, Field, FormModal, PageHeader, useFields, useLoad, useToast } from '../components/ui.jsx';

export default function Employees() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(null);
  const q = useLoad(() => api.get('/employees'));
  const depts = useLoad(() => api.get('/departments'));

  return (
    <>
      <PageHeader title="Employees" subtitle="Everyone in the company and who they report to.">
        <input className="search" placeholder="Search name, email, department…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} /> New employee</button>
      </PageHeader>
      <Async q={q}>
        {(rows) => {
          const s = search.trim().toLowerCase();
          const list = rows.filter((e) => !s || [e.name, e.email, e.departmentName, e.designation].join(' ').toLowerCase().includes(s));
          if (!list.length) return <Empty>No employees found.</Empty>;
          return (
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Name</th><th>Department</th><th>Designation</th><th>Reports to</th><th>Joined</th><th /></tr></thead>
                <tbody>
                  {list.map((e) => (
                    <tr key={e.empId}>
                      <td className="dim">{e.empId}</td>
                      <td><div className="strong">{e.name}</div><div className="sub">{e.email}</div></td>
                      <td>{e.departmentName}</td>
                      <td>{e.designation}</td>
                      <td>{e.managerName || <span className="dim">—</span>}</td>
                      <td className="nowrap dim">{fmtDate(e.dateOfJoining)}</td>
                      <td className="row-actions"><button className="btn sm ghost" onClick={() => setManaging({ e, all: rows })}>Set manager</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }}
      </Async>
      {creating && depts.data && (
        <CreateEmployee departments={depts.data} onClose={() => setCreating(false)}
          onDone={() => { toast('Employee created'); q.reload(); }} />
      )}
      {managing && (
        <SetManager employee={managing.e} all={managing.all} onClose={() => setManaging(null)}
          onDone={() => { toast('Reporting manager updated'); q.reload(); }} />
      )}
    </>
  );
}

function CreateEmployee({ departments, onClose, onDone }) {
  const [v, bind] = useFields({ name: '', email: '', designation: '', dateOfJoining: '', departmentId: '' });
  const submit = async () => {
    await api.post(`/employees?departmentId=${v.departmentId}`, {
      name: v.name, email: v.email, designation: v.designation, dateOfJoining: v.dateOfJoining,
    });
    onDone();
  };
  return (
    <FormModal title="New employee" submitLabel="Create employee" onClose={onClose} onSubmit={submit}>
      <Field label="Full name"><input {...bind('name')} required maxLength="100" autoFocus /></Field>
      <Field label="Email"><input type="email" {...bind('email')} required /></Field>
      <div className="grid2">
        <Field label="Department">
          <select {...bind('departmentId')} required>
            <option value="">Select…</option>
            {departments.map((d) => <option key={d.departmentId} value={d.departmentId}>{d.departmentName}</option>)}
          </select>
        </Field>
        <Field label="Date of joining"><input type="date" {...bind('dateOfJoining')} required /></Field>
      </div>
      <Field label="Designation"><input {...bind('designation')} required maxLength="100" /></Field>
      {departments.length === 0 && <div className="form-error flush">Create a department first.</div>}
    </FormModal>
  );
}

function SetManager({ employee, all, onClose, onDone }) {
  const [managerId, setManagerId] = useState(employee.managerId || '');
  const submit = async () => { await api.put(`/employees/${employee.empId}/manager/${managerId}`); onDone(); };
  return (
    <FormModal title={`Reporting manager · ${employee.name}`} onClose={onClose} onSubmit={submit}>
      <Field label="Reports to">
        <select value={managerId} onChange={(e) => setManagerId(e.target.value)} required>
          <option value="">Select…</option>
          {all.filter((x) => x.empId !== employee.empId).map((x) => <option key={x.empId} value={x.empId}>{x.name} — {x.designation}</option>)}
        </select>
      </Field>
    </FormModal>
  );
}
