import { num } from '../api.js';

export default function BalanceCards({ balances, onOpen }) {
  if (!balances?.length) return <div className="state">No leave balance has been assigned yet. Ask an administrator.</div>;
  return (
    <div className="cards">
      {balances.map((b) => {
        const total = Number(b.leaveBalance) + Number(b.daysUsed);
        const pct = total > 0 ? Math.min(100, (Number(b.daysUsed) / total) * 100) : 0;
        return (
          <button key={b.employeeLeaveId} className="card balance" onClick={() => onOpen?.(b)}>
            <div className="card-label">{b.leaveTypeName}</div>
            <div className="big">{num(b.leaveBalance)}<span className="unit">days left</span></div>
            <div className="bar"><i style={{ width: `${pct}%` }} /></div>
            <div className="card-foot"><span>{num(b.daysUsed)} used</span><span>{num(b.allocatedDays)} / yr</span></div>
          </button>
        );
      })}
    </div>
  );
}
