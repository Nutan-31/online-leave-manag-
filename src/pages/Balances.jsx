import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, PageHeader, useLoad } from '../components/ui.jsx';
import BalanceCards from '../components/BalanceCards.jsx';
import Ledger from '../components/Ledger.jsx';

export default function Balances() {
  const { user } = useAuth();
  const [ledger, setLedger] = useState(null);
  const q = useLoad(() => api.get(`/employee-leaves/employee/${user.employeeId}`), [user.employeeId]);
  return (
    <>
      <PageHeader title="Balances" subtitle="Select a card to see every credit and deduction." />
      <Async q={q}>{(rows) => <BalanceCards balances={rows} onOpen={setLedger} />}</Async>
      {ledger && <Ledger balance={ledger} onClose={() => setLedger(null)} />}
    </>
  );
}
