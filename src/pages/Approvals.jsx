import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, PageHeader, useLoad } from '../components/ui.jsx';
import RequestTable from '../components/RequestTable.jsx';

export default function Approvals() {
  const { user } = useAuth();
  const q = useLoad(() => api.get(`/leave-requests/manager/${user.employeeId}/pending`), [user.employeeId]);
  return (
    <>
      <PageHeader title="Approvals" subtitle="Leave and cancellation requests from people who report to you." />
      <Async q={q}>
        {(rows) => rows.length === 0
          ? <div className="state">You're all caught up — nothing to review.</div>
          : <RequestTable rows={rows} mode="review" showEmployee onChanged={q.reload} />}
      </Async>
    </>
  );
}
