import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { label } from '../api.js';

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, type = 'ok') => {
    const id = Math.random();
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), type === 'error' ? 6000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts">
        {items.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- loading data ---------- */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

/* ---------- small building blocks ---------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="head-actions">{children}</div>
    </header>
  );
}

export const Loading = () => <div className="state"><span className="spinner" /> Loading…</div>;
export const ErrorNote = ({ message }) => <div className="state error">{message}</div>;
export const Empty = ({ children }) => <div className="state">{children}</div>;

// Shows Loading / Error until data arrives
export function Async({ q, children }) {
  if (q.loading && !q.data) return <Loading />;
  if (q.error) return <ErrorNote message={q.error} />;
  return children(q.data);
}

const BADGE = {
  PENDING: 'amber', APPROVED: 'green', REJECTED: 'red', CANCELLED: 'grey', CANCELLATION_PENDING: 'violet',
  ACTIVE: 'green', INACTIVE: 'grey', ADMIN: 'gold', MANAGER: 'blue', EMPLOYEE: 'grey',
  CREDIT: 'green', DEBIT: 'red', RESTORATION: 'green', ADJUSTMENT: 'blue', CARRY_FORWARD: 'violet', ENCASHMENT: 'amber',
};
export const Badge = ({ value }) => <span className={`badge ${BADGE[value] || 'grey'}`}>{label(value)}</span>;

export function Field({ label: text, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{text}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function useFields(init) {
  const [v, setV] = useState(init);
  const bind = (k) => ({ value: v[k] ?? '', onChange: (e) => setV((p) => ({ ...p, [k]: e.target.value })) });
  return [v, bind, setV];
}

/* ---------- modal with built-in submit handling ---------- */
export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// onSubmit should call the API and may throw; the error is shown inside the form.
export function FormModal({ title, onClose, onSubmit, submitLabel = 'Save', children, wide }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await onSubmit(); onClose(); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <form onSubmit={submit}>
        <div className="modal-body">{children}</div>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Please wait…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}
