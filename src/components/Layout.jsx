import { NavLink, Outlet } from 'react-router-dom';
import {
  Building2, CalendarDays, Inbox, KeyRound, LayoutDashboard, ListChecks, LogOut,
  SlidersHorizontal, Tags, Users, UsersRound, Wallet,
} from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { Badge } from './ui.jsx';

export default function Layout() {
  const { user, logout, isAdmin, isManager } = useAuth();
  const hasEmp = !!user.employeeId;

  const groups = [
    { items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
    hasEmp && {
      title: 'My leave',
      items: [
        { to: '/my-leave', label: 'Requests', icon: CalendarDays },
        { to: '/balances', label: 'Balances', icon: Wallet },
      ],
    },
    (isManager || isAdmin) && {
      title: 'Review',
      items: [
        hasEmp && { to: '/approvals', label: 'Approvals', icon: Inbox },
        isManager && { to: '/team', label: 'My team', icon: UsersRound },
        isAdmin && { to: '/all-requests', label: 'All requests', icon: ListChecks },
      ].filter(Boolean),
    },
    isAdmin && {
      title: 'Administration',
      items: [
        { to: '/employees', label: 'Employees', icon: Users },
        { to: '/departments', label: 'Departments', icon: Building2 },
        { to: '/leave-types', label: 'Leave types', icon: Tags },
        { to: '/policies', label: 'Policies & balances', icon: SlidersHorizontal },
        { to: '/accounts', label: 'Accounts', icon: KeyRound },
      ],
    },
  ].filter(Boolean);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" />Leave<span className="brand-dim">Desk</span></div>
        <nav>
          {groups.map((g, i) => (
            <div className="nav-group" key={i}>
              {g.title && <div className="nav-title">{g.title}</div>}
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Icon size={17} strokeWidth={1.75} /> <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="user-box">
          <div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div>
          <div className="user-meta">
            <div className="user-name">{user.username}</div>
            <Badge value={user.role} />
          </div>
          <button className="icon-btn" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
