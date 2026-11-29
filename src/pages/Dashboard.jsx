import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, PageHeader, useLoad } from '../components/ui.jsx';
import BalanceCards from '../components/BalanceCards.jsx';
import RequestTable from '../components/RequestTable.jsx';
import Ledger from '../components/Ledger.jsx';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const byNewest = (a, b) => b.requestId - a.requestId;
const awaiting = (r) => r.status === 'PENDING' || r.status === 'CANCELLATION_PENDING';

export default function Dashboard() {
  const { user, isAdmin, isManager } = useAuth();
  const [ledger, setLedger] = useState(null);
  const id = user.employeeId;

  const q = useLoad(async () => {
    const out = {};
    const jobs = [];
    if (id) {
      jobs.push(api.get(`/employees/${id}`).then((d) => (out.me = d)));
      jobs.push(api.get(`/employee-leaves/employee/${id}`).then((d) => (out.balances = d)));
      jobs.push(api.get(`/leave-requests/employee/${id}`).then((d) => (out.mine = d)));
      if (isManager || isAdmin) jobs.push(api.get(`/leave-requests/manager/${id}/pending`).then((d) => (out.inbox = d)));
    }
    if (isAdmin) {
      jobs.push(api.get('/employees').then((d) => (out.employees = d)));
      jobs.push(api.get('/departments').then((d) => (out.departments = d)));
      jobs.push(api.get('/accounts').then((d) => (out.accounts = d)));
      jobs.push(api.get('/leave-requests').then((d) => (out.all = d)));
    }
    await Promise.all(jobs);
    return out;
  }, [id]);

  return (
    <>
      <Async q={q}>
        {(d) => (
          <>
            <PageHeader
              title={<span className="serif">{greeting()}, {d.me?.name?.split(' ')[0] || user.username}</span>}
              subtitle={d.me ? `${d.me.designation} · ${d.me.departmentName}` : 'Administrator account'}
            />

            {isAdmin && (
              <section>
                <div className="cards stats">
                  <Stat label="Employees" value={d.employees.length} to="/employees" />
                  <Stat label="Departments" value={d.departments.length} to="/departments" />
                  <Stat label="Active accounts" value={d.accounts.filter((a) => a.accountStatus === 'ACTIVE').length} to="/accounts" />
                  <Stat label="Awaiting decision" value={d.all.filter(awaiting).length} to="/all-requests" accent />
                </div>
              </section>
            )}

            {(isManager || (isAdmin && id)) && d.inbox && (
              <section>
                <div className="section-head"><h2>Waiting for you</h2><Link to="/approvals" className="link">Open approvals →</Link></div>
                {d.inbox.length === 0
                  ? <div className="state">You're all caught up — nothing to review.</div>
                  : <RequestTable rows={d.inbox.slice(0, 5)} mode="review" showEmployee onChanged={q.reload} />}
              </section>
            )}

            {id && (
              <>
                <section>
                  <div className="section-head"><h2>My balances</h2><Link to="/balances" className="link">Details →</Link></div>
                  <BalanceCards balances={d.balances} onOpen={setLedger} />
                </section>
                <section>
                  <div className="section-head"><h2>Recent requests</h2><Link to="/my-leave" className="link">All requests →</Link></div>
                  <RequestTable rows={[...d.mine].sort(byNewest).slice(0, 5)} mode="mine" onChanged={q.reload} />
                </section>
              </>
            )}

            {isAdmin && !id && (
              <section>
                <div className="section-head"><h2>Latest requests</h2><Link to="/all-requests" className="link">All requests →</Link></div>
                <RequestTable rows={[...d.all].sort(byNewest).slice(0, 6)} mode="all" showEmployee />
              </section>
            )}
          </>
        )}
      </Async>
      {ledger && <Ledger balance={ledger} onClose={() => setLedger(null)} />}
    </>
  );
}

function Stat({ label, value, to, accent }) {
  return (
    <Link to={to} className={`card stat ${accent ? 'accent' : ''}`}>
      <div className="card-label">{label}</div>
      <div className="big">{value}</div>
    </Link>
  );
}
