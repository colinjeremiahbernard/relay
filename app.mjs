import {analyze} from './model.mjs';

const paths = {
  logo:'<path d="M4 7h9l-3-3m3 3-3 3M20 17h-9l3-3m-3 3 3 3M4 7v5m16 0v5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  inbox:'<path d="M4 5h16l2 10v4H2v-4L4 5Z"/><path d="M2 15h6l1.5 2h5l1.5-2h6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  sparkles:'<path d="M10 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6ZM19 13l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  shield:'<path d="m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  alert:'<path d="M12 3 2.5 20h19L12 3Zm0 6v4m0 3v1"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m2-15a3 3 0 0 1 0 6m3 9v-2a4 4 0 0 0-3-4"/>',
  finance:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8m-8 6h5"/>',
  it:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4m-4 0h8"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });

const seeds = [
  ['VPN access for the sales team','Maya Chen','Urgent: the sales team is blocked without VPN access before their customer demos.', 'IT & Security','High'],
  ['Onboard two new support hires','Jordan Lee','Please schedule onboarding and orientation for two new employee hires starting Monday.', 'People Ops','Normal'],
  ['Overdue vendor invoice','Priya Patel','The vendor invoice is overdue today. Please verify the payment status with accounts payable.', 'Finance','High'],
  ['Book a room for the planning offsite','Alex Morgan','Can you book a meeting room for the team planning offsite next month?', 'Operations','Normal'],
  ['Replace monitor in the training room','Sam Rivera','Please replace the monitor in the training room. No rush.', 'IT & Security','Low'],
  ['Review travel reimbursement','Nina Brooks','Please review my travel expense reimbursement and attached receipts.', 'Finance','Normal',true],
];
const sampleRequests = seeds.map(([title, requester, source, team, priority, approved], index) => ({
  ...analyze(source), id: String(126 - index), title, requester, source, team, priority,
  status: approved ? 'Approved' : 'Needs review',
}));
const storageKey = 'relay-operations-v1';
const saved = localStorage.getItem(storageKey);
let requests = saved ? JSON.parse(saved) : sampleRequests;
let view = 'Inbox';
let priority = 'All priorities';
let activeId = null;
let toastTimer;

const teams = {'IT & Security':['it','blue'],'People Ops':['people',''],'Finance':['finance','green'],'Operations':['layers','amber'],'Unassigned':['inbox','']};
const priorities = ['High','Normal','Low'];
const views = {
  Inbox: ['Operations Inbox','Turn incoming requests into clear, ready-to-assign work.','Review queue','Review AI suggestions before requests are approved.'],
  Approved: ['Approved requests','Work that has been reviewed and approved for handoff.','Approved queue','Open a request to see what was approved.'],
  'All requests': ['All requests','Track requests from intake through approval.','Request log','Browse and filter the full request history.'],
};
function setView(next, nextPriority = 'All priorities') {
  view = next;
  priority = nextPriority;
  $('search').value = '';
  render();
}
function render() {
  const [heading, subheading, queue, description] = views[view];
  $('crumb').textContent = view;
  $('heading').textContent = heading;
  $('subheading').textContent = subheading;
  $('queue-title').textContent = queue;
  $('queue-description').textContent = description;
  const pending = requests.filter(item => item.status === 'Needs review');
  const high = pending.filter(item => item.priority === 'High').length;
  $('nav-count').textContent = pending.length;
  for (const button of document.querySelectorAll('.nav-item')) {
    const current = button.dataset.view === view;
    button.classList.toggle('active', current);
    if (current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  $('metrics').innerHTML = [
    ['Needs review', pending.length, 'inbox', '', 'Inbox', 'All priorities'],
    ['High priority', high, 'alert', 'amber', 'Inbox', 'High'],
    ['Approved', requests.length - pending.length, 'check', 'green', 'Approved', 'All priorities'],
  ].map(([label, count, symbol, color, target, filter]) => `<button class="metric" data-view="${target}" data-priority="${filter}"><span class="metric-icon ${color}">${icon(symbol)}</span><span><small>${label}</small><strong>${count}</strong></span></button>`).join('');
  $('filters').innerHTML = ['All priorities', ...priorities].map(item => `<button class="filter ${item === priority ? 'active' : ''}" aria-pressed="${item === priority}" data-priority="${item}">${item === 'All priorities' ? item : item + ' priority'}</button>`).join('');
  renderRows();
}
function renderRows() {
  const query = $('search').value.trim().toLowerCase();
  const matches = requests.filter(item =>
    (view === 'All requests' || item.status === (view === 'Inbox' ? 'Needs review' : 'Approved')) &&
    (priority === 'All priorities' || item.priority === priority) &&
    [item.title,item.requester,item.source,item.team,item.id].some(value => value.toLowerCase().includes(query))
  );
  $('rows').innerHTML = matches.map(item => {
    const [symbol, color] = teams[item.team];
    return `<tr><td><button class="request" data-id="${item.id}"><span class="request-icon ${color}">${icon(symbol)}</span><span><strong>${escape(item.title)}</strong><small>REQ-${item.id} · ${escape(item.requester)}</small></span></button></td>
    <td>${escape(item.team)}</td><td><span class="tag ${item.priority.toLowerCase()}">${item.priority}</span></td><td><span class="tag ${item.status === 'Approved' ? 'approved' : 'review'}">${item.status}</span></td><td><button class="arrow" data-id="${item.id}" aria-label="Open request ${item.id}">${icon('arrow')}</button></td></tr>`;
  }).join('');
  $('empty').hidden = matches.length > 0;
  $('result-count').textContent = `${matches.length} ${matches.length === 1 ? 'request' : 'requests'}`;
}
function header(title, subtitle) {
  return `<div class="dialog-head"><div><h2 id="dialog-title">${title}</h2><p>${subtitle}</p></div><button class="arrow" type="button" data-close aria-label="Close">${icon('close')}</button></div>`;
}
function showDialog() {
  if (!$('dialog').open) $('dialog').showModal();
}
function intake() {
  activeId = null;
  $('form').dataset.mode = 'intake';
  $('dialog-content').innerHTML = header('New request', 'Paste an email, message, or internal request to draft a work item.') + `
    <label class="field">Requester<input name="requester" placeholder="e.g. Maya Chen" maxlength="80" required></label>
    <label class="field">Original request<textarea name="source" rows="6" maxlength="6000" required placeholder="e.g. Our sales team is blocked because they can’t connect to the VPN. Can someone restore access today?"></textarea></label>
    <div class="dialog-actions"><button class="secondary" type="button" data-sample>Use example</button><button class="primary" type="submit">${icon('sparkles')} Draft request</button></div>`;
  showDialog();
}
function options(values, selected) {
  return values.map(value => `<option ${value === selected ? 'selected' : ''}>${escape(value)}</option>`).join('');
}
function review(item) {
  activeId = item.id ?? null;
  const approved = item.status === 'Approved';
  const readOnly = approved ? 'disabled' : '';
  $('form').dataset.mode = 'review';
  $('dialog-content').innerHTML = header(item.id ? 'Request REQ-' + item.id : 'Review AI draft', approved ? 'Approved for handoff.' : 'Check the source and edit the suggested work item before approval.') + `
    <label class="field">Title<input name="title" required maxlength="120" value="${escape(item.title)}" ${readOnly}></label>
    <label class="field">Summary<textarea name="summary" rows="3" required maxlength="1000" ${readOnly}>${escape(item.summary)}</textarea></label>
    <div class="form-grid"><label class="field">Team<select name="team" ${readOnly}>${options(Object.keys(teams),item.team)}</select></label><label class="field">Priority<select name="priority" ${readOnly}>${options(priorities,item.priority)}</select></label></div>
    <div class="evidence"><p><strong>AI routing evidence</strong></p><p>${escape(item.signals)}</p>${item.priorityReason ? `<p>${escape(item.priorityReason)}</p>` : ''}</div>
    <details><summary>Original request from ${escape(item.requester)}</summary><p>${escape(item.source)}</p></details>
    <div class="dialog-actions">${approved ? '<button class="primary" type="button" data-close>Done</button>' : '<button class="secondary" type="submit" value="save">Save for review</button><button class="primary" type="submit" value="approve">Approve request</button>'}</div>`;
  showDialog();
}
let draft;
$('form').addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.currentTarget));
  if (event.currentTarget.dataset.mode === 'intake') {
    const pendingSource = fields.source.trim();
    if (!pendingSource || !fields.requester.trim()) {
      const field = event.currentTarget.elements[pendingSource ? 'requester' : 'source'];
      field.setCustomValidity('Enter a value to continue.');
      field.reportValidity();
      return;
    }
    draft = {...analyze(pendingSource), source:pendingSource, requester:fields.requester.trim()};
    review(draft);
    return;
  }
  if (!Object.hasOwn(fields, 'title')) return;
  const approve = event.submitter?.value === 'approve';
  for (const name of ['title','summary']) {
    if (fields[name].trim()) continue;
    const field = event.currentTarget.elements[name];
    field.setCustomValidity('Enter a value to continue.');
    field.reportValidity();
    return;
  }
  if (approve && fields.team === 'Unassigned') {
    event.currentTarget.elements.team.setCustomValidity('Choose a team before approving.');
    event.currentTarget.elements.team.reportValidity();
    return;
  }
  const original = activeId ? requests.find(item => item.id === activeId) : draft;
  const item = {...original, ...fields, title:fields.title.trim(), summary:fields.summary.trim(),
    id:activeId || String(Math.max(0, ...requests.map(request => Number(request.id))) + 1),
    status:approve ? 'Approved' : 'Needs review'};
  const updated = activeId ? requests.map(request => request.id === activeId ? item : request) : [item, ...requests];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    notify('This browser could not save the request.');
    return;
  }
  requests = updated;
  $('dialog').close();
  setView(approve ? 'Approved' : 'Inbox');
  notify(approve ? 'Request approved.' : 'Request saved for review.');
});
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3400);
}
$('form').addEventListener('input', event => event.target.setCustomValidity?.(''));
$('form').addEventListener('change', event => event.target.setCustomValidity?.(''));
$('new').addEventListener('click', intake);
$('search').addEventListener('input', renderRows);
$('dialog').setAttribute('aria-labelledby','dialog-title');
$('dialog-content').addEventListener('click', event => {
  if (event.target.closest('[data-close]')) $('dialog').close();
  if (event.target.closest('[data-sample]')) {
    const {requester, source} = $('form').elements;
    requester.value = 'Taylor Kim';
    source.value = 'Hi team, our sales team is blocked because they cannot connect to the VPN. Could you restore access today before our customer demos?';
    requester.setCustomValidity('');
    source.setCustomValidity('');
  }
});
document.querySelector('nav').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (button) setView(button.dataset.view);
});
$('metrics').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (button) setView(button.dataset.view, button.dataset.priority);
});
$('filters').addEventListener('click', event => {
  const button = event.target.closest('[data-priority]');
  if (!button) return;
  priority = button.dataset.priority;
  render();
  [...$('filters').children].find(candidate => candidate.dataset.priority === priority)?.focus();
});
$('rows').addEventListener('click', event => {
  const button = event.target.closest('[data-id]');
  if (button) review(requests.find(item => item.id === button.dataset.id));
});
render();
