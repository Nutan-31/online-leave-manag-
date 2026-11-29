import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MyLeaves from './pages/MyLeaves.jsx';
import Balances from './pages/Balances.jsx';
import Approvals from './pages/Approvals.jsx';
import Team from './pages/Team.jsx';
import AllRequests from './pages/AllRequests.jsx';
import Employees from './pages/Employees.jsx';
import Departments from './pages/Departments.jsx';
import LeaveTypes from './pages/LeaveTypes.jsx';
import Policies from './pages/Policies.jsx';
import Accounts from './pages/Accounts.jsx';

export default function App() {
  const { user, ready, isAdmin, isManager } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Login />;

  const hasEmp = !!user.employeeId;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        {hasEmp && <Route path="my-leave" element={<MyLeaves />} />}
        {hasEmp && <Route path="balances" element={<Balances />} />}
        {hasEmp && (isManager || isAdmin) && <Route path="approvals" element={<Approvals />} />}
        {isManager && <Route path="team" element={<Team />} />}
        {isAdmin && <>
          <Route path="all-requests" element={<AllRequests />} />
          <Route path="employees" element={<Employees />} />
          <Route path="departments" element={<Departments />} />
          <Route path="leave-types" element={<LeaveTypes />} />
          <Route path="policies" element={<Policies />} />
          <Route path="accounts" element={<Accounts />} />
        </>}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
