/* =====================================================================
   Leave Management - API Tester
   Every card below = one backend endpoint. The "SECTIONS" list at the
   top is the only thing you need to read/change to add more endpoints.
   Field kinds:  P = path variable, Q = query parameter, B = JSON body
   ===================================================================== */

const BASE = ''; // same server (page is served by Spring Boot), so no CORS problems

const P = (n, l) => ({ n, l, in: 'path', type: 'number' });
const Q = (n, l) => ({ n, l, in: 'query', type: 'number' });
const B = (n, l, type = 'text', extra = {}) => ({ n, l, in: 'body', type, ...extra });

const ROLES = ['ADMIN', 'MANAGER', 'EMPLOYEE'];
const RENEWAL = ['NONE', 'MONTHLY', 'ANNUAL'];
const EXCESS = ['EXPIRE', 'ENCASH'];

const SECTIONS = {
  Departments: [
    { t: 'Create department', m: 'POST', u: '/api/departments', f: [B('departmentName', 'Department name')] },
    { t: 'List departments', m: 'GET', u: '/api/departments' },
    { t: 'Get department', m: 'GET', u: '/api/departments/{id}', f: [P('id', 'Department ID')] },
    { t: 'Assign department manager', m: 'PUT', u: '/api/departments/{departmentId}/manager/{employeeId}',
      f: [P('departmentId', 'Department ID'), P('employeeId', 'Employee ID (must belong to the department)')] },
  ],
  Employees: [
    { t: 'Create employee', m: 'POST', u: '/api/employees',
      f: [Q('departmentId', 'Department ID'), B('name', 'Name'), B('email', 'Email'),
          B('designation', 'Designation'), B('dateOfJoining', 'Date of joining', 'date')] },
    { t: 'List employees', m: 'GET', u: '/api/employees' },
    { t: 'Get employee', m: 'GET', u: '/api/employees/{id}', f: [P('id', 'Employee ID')] },
    { t: 'Assign reporting manager', m: 'PUT', u: '/api/employees/{employeeId}/manager/{managerId}',
      f: [P('employeeId', 'Employee ID'), P('managerId', 'Reporting manager ID')] },
    { t: 'Employees reporting to a manager', m: 'GET', u: '/api/employees/manager/{managerId}', f: [P('managerId', 'Manager ID')] },
  ],
  Accounts: [
    { t: 'Create account', m: 'POST', u: '/api/accounts',
      f: [B('employeeId', 'Employee ID (leave empty only for ADMIN)', 'number', { o: true }),
          B('username', 'Username'), B('password', 'Password (min 8 characters)', 'password'),
          B('role', 'Role', 'select', { options: ROLES })] },
    { t: 'List accounts', m: 'GET', u: '/api/accounts' },
    { t: 'Get account', m: 'GET', u: '/api/accounts/{id}', f: [P('id', 'Account ID')] },
    { t: 'Deactivate account', m: 'PUT', u: '/api/accounts/{id}/deactivate', f: [P('id', 'Account ID')] },
    { t: 'Activate account', m: 'PUT', u: '/api/accounts/{id}/activate', f: [P('id', 'Account ID')] },
  ],
  'Leave types': [
    { t: 'Create leave type', m: 'POST', u: '/api/leave-types',
      f: [B('leaveTypeName', 'Leave type name'), B('isPaid', 'Paid leave', 'checkbox', { checked: true })] },
    { t: 'List leave types', m: 'GET', u: '/api/leave-types' },
    { t: 'Get leave type', m: 'GET', u: '/api/leave-types/{id}', f: [P('id', 'Leave type ID')] },
  ],
  'Employee leave': [
    { t: 'Give employee a leave policy + balance', m: 'POST', u: '/api/employee-leaves',
      f: [B('employeeId', 'Employee ID', 'number'), B('leaveTypeId', 'Leave type ID (paid types only)', 'number'),
          B('allocatedDays', 'Allocated days (empty = 15)', 'number', { o: true, step: '0.5' }),
          B('renewalFrequency', 'Renewal frequency', 'select', { o: true, options: RENEWAL }),
          B('carryForwardAllowed', 'Carry forward allowed', 'checkbox'),
          B('carryForwardLimit', 'Carry forward limit', 'number', { o: true, step: '0.5' }),
          B('maximumBalance', 'Maximum balance', 'number', { o: true, step: '0.5' }),
          B('excessLeaveAction', 'Excess leave action', 'select', { o: true, options: EXCESS })] },
    { t: 'List all balances', m: 'GET', u: '/api/employee-leaves' },
    { t: 'Get one balance', m: 'GET', u: '/api/employee-leaves/{id}', f: [P('id', 'Employee leave ID')] },
    { t: 'Balances of an employee', m: 'GET', u: '/api/employee-leaves/employee/{employeeId}', f: [P('employeeId', 'Employee ID')] },
    { t: 'Transactions (ledger)', m: 'GET', u: '/api/employee-leaves/{id}/transactions', f: [P('id', 'Employee leave ID')] },
    { t: 'Admin adjustment (+ or -)', m: 'POST', u: '/api/employee-leaves/{id}/adjust',
      f: [P('id', 'Employee leave ID'), B('days', 'Days (e.g. 2 or -1.5)', 'number', { step: '0.5' })] },
    { t: 'Change policy (balance untouched)', m: 'PUT', u: '/api/employee-leaves/{id}/policy',
      f: [P('id', 'Employee leave ID'), B('allocatedDays', 'Allocated days', 'number', { step: '0.5' }),
          B('renewalFrequency', 'Renewal frequency', 'select', { options: RENEWAL }),
          B('carryForwardAllowed', 'Carry forward allowed', 'checkbox'),
          B('carryForwardLimit', 'Carry forward limit', 'number', { o: true, step: '0.5' }),
          B('maximumBalance', 'Maximum balance', 'number', { o: true, step: '0.5' }),
          B('excessLeaveAction', 'Excess leave action', 'select', { options: EXCESS })] },
    { t: 'Renew (new leave period)', m: 'POST', u: '/api/employee-leaves/{id}/renew', f: [P('id', 'Employee leave ID')] },
  ],
  'Leave requests': [
    { t: 'Apply for leave', m: 'POST', u: '/api/leave-requests',
      f: [B('employeeId', 'Employee ID', 'number'), B('leaveTypeId', 'Leave type ID', 'number'),
          B('startDate', 'Start date', 'date'), B('endDate', 'End date', 'date'),
          B('totalDays', 'Total days (only for half days, e.g. 0.5)', 'number', { o: true, step: '0.5' }),
          B('reason', 'Reason', 'text', { o: true })] },
    { t: 'List all requests', m: 'GET', u: '/api/leave-requests' },
    { t: 'Get request', m: 'GET', u: '/api/leave-requests/{id}', f: [P('id', 'Request ID')] },
    { t: 'Requests of an employee', m: 'GET', u: '/api/leave-requests/employee/{employeeId}', f: [P('employeeId', 'Employee ID')] },
    { t: 'Manager inbox (waiting for a decision)', m: 'GET', u: '/api/leave-requests/manager/{managerId}/pending', f: [P('managerId', 'Reporting manager ID')] },
    { t: 'Approve', m: 'PUT', u: '/api/leave-requests/{id}/approve', f: [P('id', 'Request ID')] },
    { t: 'Reject', m: 'PUT', u: '/api/leave-requests/{id}/reject', f: [P('id', 'Request ID')] },
    { t: 'Cancel a PENDING request', m: 'PUT', u: '/api/leave-requests/{id}/cancel', f: [P('id', 'Request ID')] },
    { t: 'Ask to cancel an APPROVED request', m: 'PUT', u: '/api/leave-requests/{id}/request-cancellation', f: [P('id', 'Request ID')] },
    { t: 'Approve cancellation', m: 'PUT', u: '/api/leave-requests/{id}/approve-cancellation', f: [P('id', 'Request ID')] },
    { t: 'Reject cancellation', m: 'PUT', u: '/api/leave-requests/{id}/reject-cancellation', f: [P('id', 'Request ID')] },
  ],
};

/* ---------------- tiny DOM helper ---------------- */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of children) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

/* ---------------- sending requests ---------------- */
/* ---------------- login session (kept only while this browser tab is open) ---------------- */
const getSession = () => { try { return JSON.parse(sessionStorage.getItem('lm_session')); } catch { return null; } };

async function call(method, url, body) {
  const options = { method, headers: {} };
  const session = getSession();
  if (session) options.headers['Authorization'] = 'Bearer ' + session.token;
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(BASE + url, options);
  } catch (e) {
    return { ok: false, status: 0, data: { message: 'Cannot reach the backend. Is Spring Boot running on port 8080?' } };
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  // token expired / account deactivated -> back to the login screen
  if (res.status === 401 && session) {
    logout('Your session ended (token expired or account inactive). Please log in again.');
  }
  return { ok: res.ok, status: res.status, data };
}

/* Builds URL + body from the form values */
function buildRequest(action, form) {
  let url = action.u;
  const query = [];
  const body = {};
  let hasBody = false;

  for (const f of action.f || []) {
    const input = form.elements[f.n];
    let value;
    if (f.type === 'checkbox') value = input.checked;
    else if (f.type === 'number') value = input.value === '' ? undefined : Number(input.value);
    else value = input.value === '' ? undefined : input.value;

    if (f.in === 'path') {
      url = url.replace('{' + f.n + '}', encodeURIComponent(value === undefined ? '' : value));
    } else if (f.in === 'query') {
      if (value !== undefined) query.push(encodeURIComponent(f.n) + '=' + encodeURIComponent(value));
    } else {
      hasBody = true;
      if (value === undefined && !f.o && f.type === 'text') value = ''; // let the server's validation answer
      if (value !== undefined) body[f.n] = value;
    }
  }
  if (query.length) url += '?' + query.join('&');
  return { url, body: hasBody ? body : undefined };
}

/* ---------------- showing results ---------------- */
function showResult(method, url, res) {
  const box = document.getElementById('resultBody');
  box.className = '';
  box.replaceChildren();

  box.append(h('div', { class: 'reqline' }, method + ' ' + url));
  box.append(h('div', { class: 'status ' + (res.ok ? 'ok' : 'bad') },
    res.status === 0 ? 'No response' : res.status + (res.ok ? ' OK' : ' Error')));

  const d = res.data;
  if (!res.ok && d && typeof d === 'object') {
    const err = h('div', { class: 'errbox' }, h('strong', {}, d.message || 'Request failed'));
    if (d.fieldErrors) for (const [k, v] of Object.entries(d.fieldErrors)) err.append(h('div', {}, k + ': ' + v));
    box.append(err);
  } else if (Array.isArray(d)) {
    box.append(d.length ? tableOf(d) : h('div', { class: 'empty' }, 'Nothing here yet.'));
  } else if (d && typeof d === 'object') {
    box.append(tableOf([d], true));
  }

  if (d !== null && d !== undefined && d !== '') {
    box.append(h('details', {}, h('summary', {}, 'Raw JSON'), h('pre', {}, JSON.stringify(d, null, 2))));
  }
}

function tableOf(rows, vertical = false) {
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const table = h('table');
  if (vertical) {
    for (const c of cols) table.append(h('tr', {}, h('th', {}, c), h('td', {}, fmt(rows[0][c]))));
  } else {
    table.append(h('tr', {}, ...cols.map(c => h('th', {}, c))));
    for (const r of rows) table.append(h('tr', {}, ...cols.map(c => h('td', {}, fmt(r[c])))));
  }
  return h('div', { class: 'tablewrap' }, table);
}
const fmt = v => (v === null || v === undefined ? '-' : String(v));

/* ---------------- building the screen ---------------- */
function buildCard(action) {
  const form = h('form');
  for (const f of action.f || []) {
    const id = action.m + action.u + f.n;
    let input;
    if (f.type === 'select') {
      input = h('select', { name: f.n, id },
        ...(f.o ? [h('option', { value: '' }, '(default)')] : []),
        ...f.options.map(o => h('option', { value: o }, o)));
    } else {
      input = h('input', { type: f.type === 'checkbox' ? 'checkbox' : f.type, name: f.n, id, step: f.step, checked: f.checked });
    }
    const label = h('label', { for: id }, f.l + (f.o ? ' (optional)' : ''));
    form.append(f.type === 'checkbox' ? h('div', { class: 'row check' }, input, label) : h('div', { class: 'row' }, label, input));
  }
  const button = h('button', { type: 'submit' }, action.m === 'GET' ? 'Fetch' : 'Send');
  form.append(button);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { url, body } = buildRequest(action, form);
    button.disabled = true;
    const res = await call(action.m, url, body);
    button.disabled = false;
    showResult(action.m, url, res);
  });

  return h('div', { class: 'card' },
    h('div', { class: 'card-head' }, h('span', { class: 'method ' + action.m }, action.m), h('h3', {}, action.t)),
    h('div', { class: 'url' }, action.u), form);
}

function showSection(name) {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.name === name));
  document.getElementById('forms').replaceChildren(...SECTIONS[name].map(buildCard));
}

const tabs = document.getElementById('tabs');
for (const name of Object.keys(SECTIONS)) {
  const b = h('button', { type: 'button', 'data-name': name }, name);
  b.addEventListener('click', () => showSection(name));
  tabs.append(b);
}

/* ---------------- demo data ----------------
   Builds the same data as section 0-3 of POSTMAN_GUIDE.md, using the real IDs the server returns.
   Stops at the first error (for example when the demo data already exists).               */
document.getElementById('seedBtn').addEventListener('click', async () => {
  const btn = document.getElementById('seedBtn');
  const box = document.getElementById('resultBody');
  box.className = '';
  box.replaceChildren(h('strong', {}, 'Loading demo data...'));
  btn.disabled = true;

  const log = (text, bad) => box.append(h('div', { class: 'log ' + (bad ? 'status bad' : '') }, text));
  const step = async (label, method, url, body) => {
    const res = await call(method, url, body);
    if (!res.ok) {
      log('Failed: ' + label + ' -> ' + (res.data && res.data.message ? res.data.message : res.status), true);
      log('Stopped. If the demo data already exists, use the other tabs instead.', true);
      throw new Error(label);
    }
    log('Done: ' + label);
    return res.data;
  };

  try {
    const it = await step('Department "Information Technology"', 'POST', '/api/departments', { departmentName: 'Information Technology' });
    await step('Department "Human Resources"', 'POST', '/api/departments', { departmentName: 'Human Resources' });

    const mk = (name, email, designation, date) =>
      step('Employee ' + name, 'POST', '/api/employees?departmentId=' + it.departmentId,
        { name, email, designation, dateOfJoining: date });
    const priya = await mk('Priya', 'priya@company.com', 'Engineering Manager', '2024-01-10');
    const rahul = await mk('Rahul', 'rahul@company.com', 'Software Developer', '2026-11-22');
    const anita = await mk('Anita', 'anita@company.com', 'Senior Developer', '2024-03-01');
    const admin = await mk('Admin User', 'admin@company.com', 'HR Admin', '2023-05-01');

    await step('Rahul reports to Priya', 'PUT', `/api/employees/${rahul.empId}/manager/${priya.empId}`);
    await step('Anita reports to Priya', 'PUT', `/api/employees/${anita.empId}/manager/${priya.empId}`);
    await step('Anita is department manager of IT', 'PUT', `/api/departments/${it.departmentId}/manager/${anita.empId}`);

    await step('Account admin.user (ADMIN)', 'POST', '/api/accounts', { employeeId: admin.empId, username: 'admin.user', password: 'Admin@12345', role: 'ADMIN' });
    await step('Account priya (MANAGER)', 'POST', '/api/accounts', { employeeId: priya.empId, username: 'priya', password: 'Manager@123', role: 'MANAGER' });
    await step('Account rahul (EMPLOYEE)', 'POST', '/api/accounts', { employeeId: rahul.empId, username: 'rahul', password: 'Employee@123', role: 'EMPLOYEE' });

    const general = await step('Leave type General Paid Leave', 'POST', '/api/leave-types', { leaveTypeName: 'General Paid Leave', isPaid: true });
    await step('Leave type Sick Leave', 'POST', '/api/leave-types', { leaveTypeName: 'Sick Leave', isPaid: true });
    await step('Leave type Unpaid Leave', 'POST', '/api/leave-types', { leaveTypeName: 'Unpaid Leave', isPaid: false });
    await step('Leave type Maternity Leave', 'POST', '/api/leave-types', { leaveTypeName: 'Maternity Leave', isPaid: true });

    await step('Rahul gets 15 days General Paid Leave', 'POST', '/api/employee-leaves', { employeeId: rahul.empId, leaveTypeId: general.leaveTypeId });
    await step('Priya gets a custom policy (carry forward 5, max 18, encash)', 'POST', '/api/employee-leaves',
      { employeeId: priya.empId, leaveTypeId: general.leaveTypeId, allocatedDays: 15, renewalFrequency: 'ANNUAL',
        carryForwardAllowed: true, carryForwardLimit: 5, maximumBalance: 18, excessLeaveAction: 'ENCASH' });

    box.append(h('div', { class: 'status ok' }, 'Demo data ready. Employee ids: ' +
      `Priya=${priya.empId}, Rahul=${rahul.empId}, Anita=${anita.empId}, Admin User=${admin.empId}. ` +
      'Now log out and log in as rahul / Employee@123 to apply for leave (use your own employee id), ' +
      'then log in as priya / Manager@123 to approve it.'));
  } catch (e) { /* already shown */ }
  btn.disabled = false;
});


/* ---------------- login / logout ---------------- */
const loginView = document.getElementById('loginView');
const appView = document.getElementById('appView');
const loginError = document.getElementById('loginError');

function showApp() {
  const session = getSession();
  loginView.hidden = true;
  appView.hidden = false;
  document.getElementById('whoami').textContent =
    session.username + ' (' + session.role + (session.employeeId ? ', employee id ' + session.employeeId : ', no employee record') + ')';
  document.getElementById('seedBtn').hidden = session.role !== 'ADMIN';
  document.getElementById('resultBody').className = 'empty';
  document.getElementById('resultBody').textContent = 'Run a request and the response appears here.';
  showSection('Departments');
}

function logout(message) {
  sessionStorage.removeItem('lm_session');
  appView.hidden = true;
  loginView.hidden = false;
  loginError.hidden = !message;
  loginError.textContent = message || '';
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await call('POST', '/api/auth/login', {
    username: document.getElementById('username').value,
    password: document.getElementById('password').value,
  });
  if (!res.ok) {
    loginError.hidden = false;
    loginError.textContent = (res.data && res.data.message) || 'Login failed';
    return;
  }
  sessionStorage.setItem('lm_session', JSON.stringify(res.data));
  document.getElementById('password').value = '';
  loginError.hidden = true;
  showApp();
});

document.getElementById('logoutBtn').addEventListener('click', () => logout());

if (getSession()) showApp(); else logout();
