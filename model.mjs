const examples = {
  'IT & Security': [
    'vpn access laptop password account locked reset login permissions', 'software license figma slack install new application', 'phishing email security alert suspicious account compromised',
    'wifi network outage server offline internet unable connect', 'provision laptop computer monitor hardware', 'SSO authentication credentials MFA access github',
  ],
  'People Ops': [
    'new hire onboarding employee start orientation first day', 'offboarding departing employee resignation exit interview', 'leave vacation pto parental sick time holiday',
    'benefits insurance payroll salary compensation payslip', 'recruiting candidate interview hiring job posting', 'employee policy handbook training performance review',
  ],
  'Finance': [
    'invoice vendor payment overdue supplier accounts payable', 'expense reimbursement receipts travel credit card', 'budget approval spend funds cost forecast',
    'purchase order procurement vendor quote renewal contract', 'billing discrepancy refund charge customer invoice', 'wire transfer bank payment tax accounting',
  ],
  'Operations': [
    'facility meeting room office maintenance broken furniture', 'shipment delivery logistics inventory warehouse supplies', 'schedule team event calendar meeting coordination room booking',
    'process workflow handoff business operations coordination', 'building repairs air conditioning cleaning office badge reception', 'shipping courier package office move',
  ],
};

const stop = new Set('a an the i we to of for on in is are was be this that you our my it and or with from at by have has had please need can could would hi hello hey thanks'.split(' '));
const tokens = text => text.toLowerCase().match(/[a-z][a-z0-9]+/g)?.filter(word => !stop.has(word)) || [];
const vocabulary = new Set(Object.values(examples).flat().flatMap(tokens));
const models = Object.entries(examples).map(([team, samples]) => {
  const words = samples.flatMap(tokens);
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
  return {team, counts, size: words.length};
});

export function analyze(message) {
  const source = message.trim();
  const words = [...new Set(tokens(source))].filter(word => vocabulary.has(word));
  const ranked = models.map(({team, counts, size}) => ({
    team,
    score: words.reduce((sum, word) => sum + Math.log((1 + (counts.get(word) || 0)) / (size + vocabulary.size)), 0),
    matches: words.filter(word => counts.has(word)),
  })).sort((a, b) => b.score - a.score);
  const [best, next] = ranked;
  const team = best.score - next.score > 0.35 && best.matches.length ? best.team : 'Unassigned';
  const prioritySignal = source.match(/\b(?:urgent|asap|blocked|outage|compromised|today|overdue|production down)\b/i);
  const priority = prioritySignal ? 'High' : /\b(?:no rush|low priority|whenever)\b/i.test(source) ? 'Low' : 'Normal';
  const cleaned = source.replace(/^(?:hi|hey|hello)(?:\s+team)?[!,.:]\s*/i, '').replace(/\s+/g, ' ');
  const first = cleaned.split(/(?<=[.!?])\s/)[0];
  const title = first.replace(/^(?:please\s+|(?:could|can|would) you\s+)/i, '').replace(/[.!?]+$/, '').replace(/^./, char => char.toUpperCase());
  return {
    title: title.length > 76 ? title.slice(0, 73).trimEnd() + '…' : title || 'Untitled request',
    summary: cleaned.length > 420 ? cleaned.slice(0, 417).trimEnd() + '…' : cleaned,
    team,
    priority,
    signals: team === 'Unassigned' ? 'Routing evidence was limited or mixed.' : 'Routing terms: ' + best.matches.join(', ') + '.',
    priorityReason: prioritySignal ? 'Urgency term: “' + prioritySignal[0] + '”. Verify it against the request.' : '',
  };
}
