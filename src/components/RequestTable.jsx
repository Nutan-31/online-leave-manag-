import { useState } from 'react';
import { api, fmtDate, num } from '../api.js';
import { Badge, Empty, useToast } from './ui.jsx';

// mode "mine"   -> the employee's own requests (cancel / request cancellation)
// mode "review" -> manager/admin decisions (approve / reject)
export default function RequestTable({ rows, mode = 'mine', onChanged, showEmployee }) {
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  const act = async (r, path, message, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(r.requestId);
    try {
      await api.put(`/leave-requests/${r.requestId}/${path}`);
      toast(message);
      onChanged?.();
    } catch (e) { toast(e.message, 'error'); }
    finally { setBusy(null); }
  };

  if (!rows?.length) return <Empty>Nothing to show here yet.</Empty>;

  const Btn = ({ r, path, text, msg, kind = 'ghost', confirm }) => (
    <button className={`btn sm ${kind}`} disabled={busy === r.requestId} onClick={() => act(r, path, msg, confirm)}>{text}</button>
  );

  const actions = (r) => {
    if (mode === 'mine') {
      if (r.status === 'PENDING') return <Btn r={r} path="cancel" text="Cancel" msg="Request cancelled" confirm="Cancel this leave request?" />;
      if (r.status === 'APPROVED') return <Btn r={r} path="request-cancellation" text="Request cancellation" msg="Cancellation requested" confirm="Ask your manager to cancel this approved leave?" />;
      return null;
    }
    if (mode === 'review') {
      if (r.status === 'PENDING') return (<>
        <Btn r={r} path="approve" text="Approve" kind="primary" msg="Leave approved" />
        <Btn r={r} path="reject" text="Reject" msg="Leave rejected" confirm="Reject this leave request?" />
      </>);
      if (r.status === 'CANCELLATION_PENDING') return (<>
        <Btn r={r} path="approve-cancellation" text="Approve cancellation" kind="primary" msg="Cancellation approved — balance restored" />
        <Btn r={r} path="reject-cancellation" text="Keep leave" msg="Cancellation rejected" />
      </>);
    }
    return null;
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {showEmployee && <th>Employee</th>}
            <th>Leave</th><th>Dates</th><th className="num">Days</th><th>Status</th><th>Applied</th><th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.requestId}>
              {showEmployee && <td className="strong">{r.employeeName}</td>}
              <td>
                <div className="strong">{r.leaveTypeName}</div>
                {r.reason && <div className="sub" title={r.reason}>{r.reason}</div>}
              </td>
              <td className="nowrap">{fmtDate(r.startDate)}{r.startDate !== r.endDate && <> <span className="dim">→</span> {fmtDate(r.endDate)}</>}</td>
              <td className="num">{num(r.totalDays)}</td>
              <td><Badge value={r.status} /></td>
              <td className="nowrap dim">{fmtDate(r.appliedAt)}</td>
              <td className="row-actions">{actions(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
