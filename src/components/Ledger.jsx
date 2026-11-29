import { api, fmtDateTime, num } from '../api.js';
import { Async, Badge, Empty, Modal, useLoad } from './ui.jsx';

// Shows every credit / debit on one balance (GET /employee-leaves/{id}/transactions)
export default function Ledger({ balance, onClose }) {
  const q = useLoad(() => api.get(`/employee-leaves/${balance.employeeLeaveId}/transactions`), [balance.employeeLeaveId]);
  return (
    <Modal title={`${balance.leaveTypeName} · ledger`} onClose={onClose} wide>
      <div className="modal-body">
        <p className="muted tight">{balance.employeeName} — current balance <b>{num(balance.leaveBalance)}</b> days</p>
        <Async q={q}>
          {(rows) => !rows.length ? <Empty>No transactions yet.</Empty> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Type</th><th className="num">Days</th><th className="num">Balance after</th><th>Request</th></tr></thead>
                <tbody>
                  {[...rows].reverse().map((t) => (
                    <tr key={t.transactionId}>
                      <td className="nowrap dim">{fmtDateTime(t.transactionDate)}</td>
                      <td><Badge value={t.transactionType} /></td>
                      <td className={`num ${Number(t.days) < 0 ? 'neg' : 'pos'}`}>{Number(t.days) > 0 ? '+' : ''}{num(t.days)}</td>
                      <td className="num">{num(t.balanceAfter)}</td>
                      <td className="dim">{t.requestId ? `#${t.requestId}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Async>
      </div>
    </Modal>
  );
}
