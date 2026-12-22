// Input is the published projection for one authorised athlete and programme.
export function assessments(rows = []) {
  const ordered = rows.filter(r=>r && Number.isFinite(r.value) && r.metric && r.unit && r.protocol && ['higher','lower'].includes(r.direction) && /^\d{4}-\d{2}-\d{2}$/.test(r.tested_on)).sort((a,b) => a.tested_on.localeCompare(b.tested_on));
  const baselines = new Map();
  return ordered.map(row => {
    const key = JSON.stringify([row.metric, row.unit, row.protocol, row.direction]);
    if (row.stage === 'baseline') baselines.set(key, row);
    const base = baselines.get(key);
    const comparable = row.stage === 'retest' && base && base.tested_on < row.tested_on;
    const change = comparable ? (row.value - base.value) * (row.direction === 'lower' ? -1 : 1) : null;
    const percent = comparable && base.value > 0 ? change * 100 / base.value : null;
    return {...row, baseline: comparable ? base : null, change, percent};
  });
}
const signed = (n,digits) => (n > 0 ? '+' : '') + Number(n.toFixed(digits));
export function improvement(row) {
  if (row.change == null) return '';
  return signed(row.change,3)+' '+row.unit+(row.percent == null ? '' : ' ('+signed(row.percent,1)+'%)');
}
export function featured(history) {
  const latest = new Map();
  for (const row of history) latest.set(row.metric,row);
  return [...latest.values()].filter(r=>r.featured && r.change != null)
    .sort((a,b)=>a.featured-b.featured || a.metric.localeCompare(b.metric)).slice(0,3);
}
