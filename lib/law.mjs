// 세법 파일: the tax rules the kit uses live in one file per year (rules/2026.json, rules/2027.json ...), each rule with
// its official source and the day it was checked. `law update` is how they change: the agent reads only official pages
// (국가법령정보센터, 국세청, 재정경제부), writes a proposal file, `law diff` shows what would change with sources and
// dates, and `law apply --ok` writes it only after the person said OK. Nothing here is tax advice.
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

export const OFFICIAL_HOSTS = ['law.go.kr', 'nts.go.kr', 'mofe.go.kr', 'moef.go.kr', 'hometax.go.kr'];
export const UPDATE_SOURCES = [
  {name: '국가법령정보센터 (법 조문, 시행일)', url: 'https://www.law.go.kr'},
  {name: '국세청 세목별 안내 (기한, 세율)', url: 'https://www.nts.go.kr'},
  {name: '국세청 세무일정 (그해 실제 기한)', url: 'https://www.nts.go.kr/nts/ad/taxSchdul/selectList.do?mi=135747'},
  {name: '재정경제부 세제개편안 (다음 해에 바뀔 것)', url: 'https://mofe.go.kr/2026/taxlaw.do'},
];

export function isOfficial(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return OFFICIAL_HOSTS.some((d) => h === d || h.endsWith('.' + d));
  } catch { return false; }
}

const kitDir = () => path.join(KIT, 'rules');
const wsDir = (ws) => (ws ? path.join(path.resolve(ws), 'rules') : null);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const years = (dir) => (dir && fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => /^(\d{4})\.json$/.exec(f)).filter(Boolean).map((m) => +m[1]) : []);

// The rules for a year: the newest file at or before that year. A file in the workspace rules/ folder (made by
// `law apply`) wins over the one that came with the kit, rule by rule, unless the kit's rule was checked on a later day:
// a kit update must reach people who applied an older version of the same rule.
export function loadRules(year = new Date().getFullYear(), {ws = null} = {}) {
  const y = +year;
  const pick = (dir) => years(dir).filter((x) => x <= y).sort((a, b) => b - a)[0];
  const ky = pick(kitDir()) ?? Math.min(...years(kitDir()));
  const base = readJson(path.join(kitDir(), `${ky}.json`));
  const wy = pick(wsDir(ws));
  if (wy === undefined || wy < ky) return {...base, file: `rules/${ky}.json`, fromWorkspace: false};
  const mine = readJson(path.join(wsDir(ws), `${wy}.json`));
  return {...base, ...mine, rules: mergeById(base.rules, dated(mine.rules, mine.checked), true), changes: mergeById(base.changes, dated(mine.changes, mine.checked), true), file: `rules/${wy}.json (내 작업 폴더)`, fromWorkspace: true};
}
function mergeById(a = [], b = [], newerWins = false) {
  const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b || []) if (!newerWins || !(m.get(x.id)?.checked > (x.checked || ''))) m.set(x.id, x);
  return [...m.values()];
}
// each rule keeps its own checked date: the file's date moves on with every later proposal
const dated = (xs, checked) => (xs || []).map((x) => (x.checked || !checked ? x : {...x, checked}));
export const rule = (rules, id) => rules.rules.find((r) => r.id === id);

// official deadlines for a year from the rules (국세청 세무일정), keyed like calendar.mjs keys
export function officialDeadlines(year) {
  try { const r = loadRules(year); return {map: (r.deadlines || {})[String(year)] || {}, source: r.deadlineSource}; } catch { return {map: {}, source: null}; }
}

// changes that matter to these entity types, newest first; `applies: false` are proposals shown but not used
export function changesFor(rules, types) {
  const t = new Set(types);
  return (rules.changes || []).filter((c) => !c.for || c.for.some((x) => t.has(x)));
}

// What `law update` asks the agent to do. Returns the plan as data; the CLI prints it.
export function updatePlan(year, {ws = null} = {}) {
  const cur = loadRules(year, {ws});
  return {
    year: +year,
    current: cur.file,
    checked: cur.checked,
    sources: UPDATE_SOURCES,
    recheck: cur.rules.map((r) => ({id: r.id, title: r.title, urls: r.sources.map((s) => s.url)})),
    proposal: path.join('rules', `proposed-${year}.json`),
  };
}

// Compare a proposal with the rules in use. Every changed rule must carry official sources and a checked date.
export function diffRules(cur, prop) {
  const out = [];
  const problems = (x) => {
    const p = [];
    if (!x.sources || !x.sources.length) p.push('출처가 없어요');
    for (const s of x.sources || []) if (!isOfficial(s.url)) p.push(`공식 출처가 아니에요: ${s.url}`);
    if (!x.checked && !prop.checked) p.push('확인한 날짜가 없어요');
    if (x.verified === false) p.push('확인 안 된 내용이에요 (verified: false)');
    return p;
  };
  const byId = new Map((cur.rules || []).map((r) => [r.id, r]));
  for (const r of prop.rules || []) {
    const old = byId.get(r.id);
    if (!old) { out.push({type: 'new', id: r.id, title: r.title, after: r.value, sources: r.sources || [], checked: r.checked || prop.checked, problems: problems(r)}); continue; }
    const fields = ['value', 'law', 'title'].filter((k) => JSON.stringify(old[k]) !== JSON.stringify(r[k]));
    if (fields.length || JSON.stringify(old.thresholds) !== JSON.stringify(r.thresholds) || JSON.stringify(old.tiers) !== JSON.stringify(r.tiers)) out.push({type: 'changed', id: r.id, title: r.title, before: old.value, after: r.value, sources: r.sources || [], checked: r.checked || prop.checked, problems: problems(r)});
  }
  const curChanges = new Set((cur.changes || []).map((c) => c.id));
  for (const c of prop.changes || []) if (!curChanges.has(c.id)) out.push({type: 'news', id: c.id, title: c.title, before: c.before, after: c.after, effective: c.effective, status: c.status, sources: c.sources || [], checked: c.checked || prop.checked, problems: problems(c)});
  return out;
}

// Write the proposal into the workspace rules/<year>.json. Only with ok === true (the person said OK), and only when
// every change has official sources.
export function applyRules(ws, prop, {ok = false} = {}) {
  if (!ws) throw new Error('No workspace: run inside your accounting folder or pass --ws <folder>.');
  const year = +prop.year;
  if (!year) throw new Error('The proposal has no "year".');
  const cur = loadRules(year, {ws});
  const d = diffRules(cur, prop);
  const bad = d.filter((x) => x.problems.length);
  if (bad.length) return {applied: false, diff: d, reason: 'problems'};
  if (!ok) return {applied: false, diff: d, reason: 'no-ok'};
  const dir = wsDir(ws);
  fs.mkdirSync(dir, {recursive: true});
  const f = path.join(dir, `${year}.json`);
  const prev = fs.existsSync(f) ? readJson(f) : {year, rules: [], changes: []};
  const next = {...prev, ...prop, rules: mergeById(dated(prev.rules, prev.checked), dated(prop.rules, prop.checked)), changes: mergeById(dated(prev.changes, prev.checked), dated(prop.changes, prop.checked)), appliedOn: new Date().toLocaleDateString('sv-SE')};
  fs.writeFileSync(f, JSON.stringify(next, null, 2) + '\n');
  return {applied: true, diff: d, file: f};
}
