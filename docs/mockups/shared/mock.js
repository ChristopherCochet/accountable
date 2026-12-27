// Made-up data for the mockups, plus the spec's rules, so all designs show the same figures.
// "Today" is fixed so the screenshots can be repeated.
const TODAY = '2026-12-17';
const STAGES = [
  ['new', 'New', '#118AB2', 10], ['qualified', 'Qualified', '#FFC145', 25],
  ['proposal', 'Proposal', '#F78C6B', 50], ['negotiation', 'Negotiation', '#06D6A0', 75],
  ['won', 'Won', '#04956F', 100], ['lost', 'Lost', '#CDD8DB', 0],
].map(([id, name, color, prob]) => ({ id, name, color, prob }));

const DEALS = [
  ['new', 'Warehouse scanners', 'Harborline Freight', 38000, '2027-02-26'],
  ['new', 'Patient booking system', 'Kestrelway Dental', 24000, '2027-03-05'],
  ['new', 'Catalog reprint', 'Copperleaf Print', 6500, '2027-01-29'],
  ['new', 'Solar monitoring', 'Tidewell Energy', 72000, '2027-03-12'],
  ['new', 'Staff training days', 'Oakfold Joinery', 4800, '2027-01-22'],
  ['qualified', 'Robot arm servicing', 'Solwick Robotics', 58000, '2027-02-12'],
  ['qualified', 'Cold storage upgrade', 'Bramwick Foods', 46000, '2027-02-19'],
  ['qualified', 'Case file archive', 'Marlowe & Finch', 15500, '2026-12-10'],
  ['qualified', 'Lobby refurbishment', 'Pinecove Hotels', 33000, '2027-01-28'],
  ['qualified', 'Classroom tablets', 'Northfold Schools', 27000, '2027-02-05'],
  ['proposal', 'Fleet tracking', 'Harborline Freight', 96000, '2027-01-20', 60],
  ['proposal', 'Turbine inspection', 'Tidewell Energy', 120000, '2027-01-29'],
  ['proposal', 'Label printing', 'Bramwick Foods', 12500, '2026-12-14'],
  ['proposal', 'Room booking screens', 'Pinecove Hotels', 21000, '2027-01-15'],
  ['proposal', 'Workshop extraction', 'Oakfold Joinery', 18000, '2027-01-08'],
  ['negotiation', 'Assembly line sensors', 'Solwick Robotics', 145000, '2027-01-12', 80],
  ['negotiation', 'Contract review tool', 'Marlowe & Finch', 48000, '2026-12-15'],
  ['negotiation', 'Reception displays', 'Kestrelway Dental', 9500, '2026-12-22'],
  ['won', 'Imaging equipment', 'Kestrelway Dental', 64000, '2026-12-11'],
  ['won', 'Packing line audit', 'Bramwick Foods', 31000, '2026-12-04'],
  ['won', 'Route planning', 'Harborline Freight', 52000, '2026-10-21'],
  ['won', 'Site survey', 'Tidewell Energy', 84000, '2026-07-16'],
  ['won', 'Timber stock system', 'Oakfold Joinery', 35000, '2026-05-13'],
  ['won', 'Test bench', 'Solwick Robotics', 42000, '2026-04-22'],
  ['won', 'Guest wifi', 'Pinecove Hotels', 26000, '2026-04-09'],
  ['won', 'Library desks', 'Northfold Schools', 18000, '2026-02-18'],
  ['lost', 'Brochure run', 'Copperleaf Print', 5200, '2026-11-25'],
  ['lost', 'Archive move', 'Marlowe & Finch', 22000, '2026-09-30'],
  ['lost', 'School minibus', 'Northfold Schools', 39000, '2026-08-12'],
  ['lost', 'Spa fit-out', 'Pinecove Hotels', 88000, '2026-06-03'],
].map(([stage, name, org, value, close, prob]) => ({
  stage, name, org, value, close, prob: prob ?? STAGES.find(s => s.id === stage).prob,
  late: !['won', 'lost'].includes(stage) && close < TODAY,
}));

const FOLLOWUPS = [
  ['2026-12-14', 'Send revised contract terms', 'Contract review tool', 'Marlowe & Finch'],
  ['2026-12-15', 'Chase sign-off on label samples', 'Label printing', 'Bramwick Foods'],
  ['2026-12-16', 'Call back about archive budget', 'Priya Lindqvist', 'Marlowe & Finch'],
  ['2026-12-17', 'Confirm sensor delivery dates', 'Assembly line sensors', 'Solwick Robotics'],
  ['2026-12-18', 'Email fleet tracking quote', 'Fleet tracking', 'Harborline Freight'],
  ['2026-12-21', 'Check display sizes', 'Reception displays', 'Kestrelway Dental'],
  ['2026-12-22', 'Book site visit', 'Turbine inspection', 'Tidewell Energy'],
  ['2026-12-28', 'Ask about spring term plans', 'Tomas Adeyrin', 'Northfold Schools'],
  ['2026-12-30', 'Share refurbishment photos', 'Lobby refurbishment', 'Pinecove Hotels'],
].map(([date, text, about, org]) => ({ date, text, about, org, overdue: date < TODAY }));

const ACTIVITY = [
  ['call', 'Agreed sensor count for lines 1 to 3', 'Assembly line sensors', '40 min ago'],
  ['move', 'Moved from Proposal to Negotiation', 'Reception displays', '2 hours ago'],
  ['email', 'Sent fleet tracking outline', 'Fleet tracking', '3 hours ago'],
  ['note', 'Prefers delivery before the January term', 'Tomas Adeyrin', 'Yesterday'],
  ['status', 'Status changed from Lead to Qualified', 'Ines Calloway', 'Yesterday'],
  ['call', 'Talked through turbine access', 'Turbine inspection', '2 days ago'],
  ['email', 'Sent label samples', 'Label printing', '3 days ago'],
  ['move', 'Moved from New to Qualified', 'Classroom tablets', '3 days ago'],
  ['note', 'Budget meeting is in January', 'Cold storage upgrade', '4 days ago'],
  ['move', 'Moved from Negotiation to Won', 'Imaging equipment', '6 days ago'],
].map(([kind, text, about, when]) => ({ kind, text, about, when }));

// ---- Rules ----
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const value = list => sum(list, d => d.value);
const expected = list => Math.round(sum(list, d => d.value * d.prob / 100));
const inStage = id => DEALS.filter(d => d.stage === id);
const OPEN = DEALS.filter(d => !['won', 'lost'].includes(d.stage));
const WON = inStage('won');
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((name, i) => {
  const deals = WON.filter(d => +d.close.slice(5, 7) === i + 1);
  return { name, count: deals.length, revenue: value(deals) };
});
const THIS_MONTH = MONTHS[11];
const FUNNEL = STAGES.slice(0, 5).map((s, i) => {
  const deals = DEALS.filter(d => STAGES.slice(i, 5).some(x => x.id === d.stage));
  return { ...s, value: value(deals), count: deals.length };
});
const OVERDUE = FOLLOWUPS.filter(f => f.overdue);

// ---- Text ----
const usd = n => `<span class="num">$${n.toLocaleString('en-US')}<span class="cur">USD</span></span>`;
const short = n => n ? `$${Math.round(n / 1000)}k` : '$0';
const day = d => { const [y, m, n] = d.split('-').map(Number);
  return `${MONTHS[m - 1].name} ${n}`; };
const num = t => `<span class="num">${t}</span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---- Icons ----
const P = {
  dashboard: '<path d="M3 17V9m6 8V3m6 14v-6"/>', organizations: '<path d="M3 17V4h8v13M11 8h6v9M1.500 17h17M6 7.500h2M6 11h2"/>',
  contacts: '<circle cx="10" cy="6.500" r="3.500"/><path d="M3 17c.6-4 3.400-5.500 7-5.500s6.400 1.500 7 5.500"/>',
  deals: '<path d="M3 6h14v11H3zM7 6V3h6v3M3 11h14"/>', pipeline: '<path d="M3 3h3.500v14H3zM8.300 3h3.500v9H8.300zM13.500 3H17v6h-3.500z"/>',
  call: '<path d="M4 3h3l1.500 4-2 1.500a10 10 0 0 0 5 5l1.500-2 4 1.500v3c0 1-1 1-1.500 1C9 17 3 11 3 4.500 3 4 3 3 4 3z"/>',
  email: '<path d="M2.500 4.500h15v11h-15zM3 5l7 6 7-6"/>', note: '<path d="M4 3h12v9l-5 5H4zM11 17v-5h5"/>',
  move: '<path d="M3 10h13M11 5l5 5-5 5"/>', status: '<path d="M4 10.500l4 4 8-9"/>',
};
const icon = (k, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${P[k]}</svg>`;
// Two sails, from the ship in the Accountable illustration.
const sails = (a, b) => `<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M12 2v18H2C7 15 10.500 9 12 2z" fill="${a}"/><path d="M15 7c1 6 5 10.500 11 13H15z" fill="${b}"/><path d="M3 23h22l-3 4H6z" fill="${a}"/></svg>`;

function nav(letter, current, wrap = '') {
  return ['dashboard', 'organizations', 'contacts', 'deals', 'pipeline'].map(k => {
    const label = `${icon(k)}<span>${k[0].toUpperCase() + k.slice(1)}</span>`;
    // Only the two mocked-up pages are links.
    return ['dashboard', 'pipeline'].includes(k)
      ? `<a href="${letter}-${k}.html"${k === current ? ' aria-current="page"' : ''}>${label}</a>` : `<a aria-disabled="true">${label}</a>`;
  }).join('');
}

// ---- Charts (plain SVG, drawn at the size of their box) ----
const niceMax = (max, step) => Math.ceil(max / step) * step;
function lineChart(el, { h = 200, color = '#04956F', fill = null, left = 52, labels = true, months = true, right = 16 } = {}) {
  const w = el.clientWidth, top = 26, bottom = months ? 28 : 10, max = niceMax(Math.max(...MONTHS.map(m => m.revenue)), 25000);
  const step = (w - left - right) / 12, x = i => left + step * (i + .5), y = v => top + (h - top - bottom) * (1 - v / max);
  const pts = MONTHS.map((m, i) => `${x(i)},${y(m.revenue)}`).join(' ');
  const best = Math.max(...MONTHS.map(m => m.revenue));
  let s = `<text class="axis-title" x="0" y="10">USD</text>`;
  for (let v = 0; v <= max; v += max / 4) s += `<line x1="${left}" x2="${w - right}" y1="${y(v)}" y2="${y(v)}" stroke="#E3EAEC"/><text class="axis" x="${left - 10}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`;
  if (fill) s += `<polygon points="${x(0)},${y(0)} ${pts} ${x(11)},${y(0)}" fill="${fill}"/>`;
  s += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  MONTHS.forEach((m, i) => {
    if (m.revenue) s += `<circle cx="${x(i)}" cy="${y(m.revenue)}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/>`;
    if (labels && (m.revenue === best || i === 11)) s += `<text class="mark" x="${x(i)}" y="${y(m.revenue) - 12}" text-anchor="middle">${short(m.revenue)}</text>`;
    if (months) s += `<text class="axis" x="${x(i)}" y="${h - 6}" text-anchor="middle">${step < 34 ? m.name[0] : m.name}</text>`;
  });
  el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Line chart of revenue won per month in USD, last 12 months">${s}</svg>`;
}
function barChart(el, { h = 200, color = '#06D6A0', left = 8, right = 8, barW = 28, name = '' } = {}) {
  const w = el.clientWidth, top = 22, bottom = 28, max = Math.max(...MONTHS.map(m => m.count));
  const step = (w - left - right) / 12, x = i => left + step * (i + .5), base = h - bottom, bw = Math.min(barW, step * .62);
  let s = name ? `<text class="axis-title" x="0" y="${base - 4}">${name}</text>` : '';
  s += `<line x1="${left}" x2="${w - right}" y1="${base}" y2="${base}" stroke="#CDD8DB"/>`;
  MONTHS.forEach((m, i) => {
    const bh = (base - top) * m.count / max;
    if (m.count) s += `<path d="M${x(i) - bw / 2} ${base}v${-bh + 5}q0-5 5-5h${bw - 10}q5 0 5 5v${bh - 5}z" fill="${color}"/><text class="mark" x="${x(i)}" y="${base - bh - 7}" text-anchor="middle">${m.count}</text>`;
    s += `<text class="axis" x="${x(i)}" y="${h - 6}" text-anchor="middle">${step < 34 ? m.name[0] : m.name}</text>`;
  });
  el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Bar chart of deals won per month, last 12 months">${s}</svg>`;
}
// The pipeline as a river: height at each stage is the value that reached it.
// `edges` are the x positions where one stage ends and the next begins.
function river(el, { h = 220, edges }) {
  const w = el.clientWidth, max = FUNNEL[0].value, H = i => Math.max(h * FUNNEL[Math.min(i, 4)].value / max, 4), mid = h / 2;
  let s = '';
  FUNNEL.forEach((f, i) => {
    const x0 = edges[i], x1 = edges[i + 1], a = H(i) / 2, b = H(i + 1) / 2, bend = x0 + (x1 - x0) * .55, c = (x1 - bend) / 2;
    s += `<path d="M${x0} ${mid - a}H${bend}C${bend + c} ${mid - a} ${x1 - c} ${mid - b} ${x1} ${mid - b}V${mid + b}C${x1 - c} ${mid + b} ${bend + c} ${mid + a} ${bend} ${mid + a}H${x0}z" fill="${f.color}"/>`;
  });
  el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="Value that reached each pipeline stage, in USD">${s}</svg>`;
}
const draw = f => { const go = () => f(); document.fonts.ready.then(go); addEventListener('resize', go); };
