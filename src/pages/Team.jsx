import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, Empty, PageHeader, useLoad } from '../components/ui.jsx';
import BalanceCards from '../components/BalanceCards.jsx';
import RequestTable from '../components/RequestTable.jsx';
import Ledger from '../components/Ledger.jsx';

export default function Team() {
  const { user } = useAuth();
  const [picked, setPicked] = useState(null);
  const q = useLoad(
    () => user.employeeId ? api.get(`/employees/manager/${user.employeeId}`) : Promise.resolve([]),
    [user.employeeId]
  );
  return (
    <>
      <PageHeader title="My team" subtitle="People who report to you." />
      <Async q={q}>
        {(rows) => !rows.length ? <Empty>No one reports to you yet.</Empty> : (
          <>
            <div className="people">
              {rows.map((e) => (
                <button key={e.empId} className={`person ${picked?.empId === e.empId ? 'on' : ''}`} onClick={() => setPicked(e)}>
                  <span className="avatar">{e.name.slice(0, 1)}</span>
                  <span><b>{e.name}</b><small>{e.designation}</small></span>
                </button>
              ))}
            </div>
            {picked && <Detail key={picked.empId} person={picked} />}
          </>
        )}
      </Async>
    </>
  );
}

function Detail({ person }) {
  const [ledger, setLedger] = useState(null);
  const balances = useLoad(() => api.get(`/employee-leaves/employee/${person.empId}`), [person.empId]);
  const reqs = useLoad(() => api.get(`/leave-requests/employee/${person.empId}`), [person.empId]);
  return (
    <>
      <section>
        <div className="section-head"><h2>{person.name} · balances</h2></div>
        <Async q={balances}>{(b) => <BalanceCards balances={b} onOpen={setLedger} />}</Async>
      </section>
      <section>
        <div className="section-head"><h2>Requests</h2></div>
        <Async q={reqs}>
          {(r) => <RequestTable rows={[...r].sort((a, b) => b.requestId - a.requestId)} mode="review" onChanged={reqs.reload} />}
        </Async>
      </section>
      {ledger && <Ledger balance={ledger} onClose={() => setLedger(null)} />}
    </>
  );
}
