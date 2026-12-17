import { ITEMS, TIPS, UNITS } from "./data";
import type { Finished, GradeState, Item, Mode, Save, Session, Step } from "./types";

export const STORAGE_KEY = "code-practice-v1";
export const THEME_KEY = "code-practice-theme";
export const BOX_DAYS = [0, 0, 1, 3, 7];
export const HINT_COST = 2;
export const PRAISE = ["Nice!", "Got it!", "Sharp!", "Yes!", "Clean!", "Nailed it!"];

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}

export function today(): string {
  return dayKey(new Date());
}

export function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map((x) => Number(x));
  return dayKey(new Date(y, m - 1, d + delta));
}

export function dayNum(key: string): number {
  const [y, m, d] = key.split("-").map((x) => Number(x));
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function emptySave(): Save {
  return { v: 1, xp: 0, sessions: 0, perfect: 0, streak: 0, best: 0, lastDay: "", days: {}, rec: {}, tips: {} };
}

export function loadSave(): Save {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<Save>;
    return { ...emptySave(), ...parsed, days: parsed.days || {}, rec: parsed.rec || {}, tips: parsed.tips || {} };
  } catch {
    return emptySave();
  }
}

export function storeSave(save: Save): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function liveStreak(save: Save, day = today()): number {
  if (save.lastDay === day || save.lastDay === shiftDay(day, -1)) return save.streak;
  return 0;
}

export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

export function normQuotes(s: string): string {
  return s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
}

export function dedent(code: string): string {
  const lines = code.replace(/\r/g, "").split("\n");
  while (lines.length && lines[0].trim() === "") lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
  let min = 999;
  for (const line of lines) {
    if (line.trim() === "") continue;
    const indent = line.length - line.trimStart().length;
    if (indent < min) min = indent;
  }
  if (min === 999) min = 0;
  return lines.map((line) => line.slice(min).replace(/\s+$/, "")).join("\n");
}

export function looseEq(a: string, b: string): boolean {
  const x = dedent(normQuotes(a)).replace(/\s+/g, "");
  const y = dedent(normQuotes(b)).replace(/\s+/g, "");
  if (x === y) return true;
  return x.replace(/"/g, "'") === y.replace(/"/g, "'");
}

export function matches(given: string, item: Item): boolean {
  const options = [item.ans ?? "", ...(item.accept || [])];
  return options.some((option) => looseEq(given, option));
}

export function levelOf(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

export function isTyped(item: Item, sessions: number): boolean {
  if (item.k === "type") return true;
  if (item.k === "fill") {
    const num = Number(item.id.split("-")[1] || "0");
    return (sessions + num) % 3 === 2;
  }
  return false;
}

export function xpGain(ok: boolean, review: boolean, usedHint: boolean): number {
  if (!ok) return 0;
  return Math.max(0, (review ? 12 : 10) - (usedHint ? HINT_COST : 0));
}

export function isCorrect(item: Item, state: GradeState): boolean {
  if (item.k === "mc") return (item.opts || [])[state.picked ?? -1] === item.ans;
  if (item.k === "bug") return state.picked !== null && state.picked + 1 === Number(item.ans);
  if (item.k === "order") return state.order.length === (item.lines || []).length && state.order.every((value, index) => value === index);
  if (state.typedMode) {
    const parts = (item.ans || "").split(";;");
    if (parts.length > 1) {
      const given = state.typed.split(/[,;\s]+/).filter((part) => part.length > 0);
      const byPart = given.length === parts.length && given.every((part, index) => looseEq(part, parts[index]));
      if (byPart) return true;
      return (item.accept || []).some((option) => looseEq(state.typed, option));
    }
    return matches(state.typed, item);
  }
  const parts = (item.ans || "").split(";;");
  return parts.every((part, index) => looseEq(state.blanks[index] || "", part));
}

export function canSubmit(item: Item, state: GradeState): boolean {
  if (item.k === "mc" || item.k === "bug") return state.picked !== null;
  if (item.k === "order") return state.order.length === (item.lines || []).length;
  if (state.typedMode) return state.typed.trim() !== "";
  const needed = (item.ans || "").split(";;").length;
  return state.blanks.filter((blank) => blank).length === needed;
}

export function correctText(item: Item): string {
  if (item.k === "bug") {
    const line = (item.lines || [])[Number(item.ans) - 1] || "";
    return "Line " + item.ans + ": " + line.trim();
  }
  if (item.k === "order") return (item.lines || []).join("\n");
  if (item.k === "fill") {
    let index = 0;
    const parts = (item.ans || "").split(";;");
    return (item.code || "").replace(/___/g, () => parts[index++] ?? "");
  }
  return item.ans || "";
}

export function boxOf(save: Save, id: string): number {
  return save.rec[id]?.box || 0;
}

export function countOf(unitId: string): number {
  return ITEMS.filter((item) => item.u === unitId).length;
}

export function masteredOf(save: Save, unitId: string): number {
  return ITEMS.filter((item) => item.u === unitId && boxOf(save, item.id) >= 1).length;
}

export function masteredAll(save: Save): number {
  return ITEMS.filter((item) => boxOf(save, item.id) >= 1).length;
}

export function reviewItems(save: Save): Item[] {
  return ITEMS.filter((item) => save.rec[item.id]?.miss);
}

export function frontierIndex(save: Save): number {
  for (let i = 0; i < UNITS.length; i++) {
    if (masteredOf(save, UNITS[i].id) < countOf(UNITS[i].id)) return i;
  }
  return UNITS.length - 1;
}

export function dueReviews(save: Save, day = today()): Item[] {
  const todayNumber = dayNum(day);
  const ids = reviewItems(save).map((item) => item.id);
  const due = ids.filter((id) => save.rec[id].due <= todayNumber);
  const later = ids.filter((id) => save.rec[id].due > todayNumber);
  const byBox = (a: string, b: string) => save.rec[a].box - save.rec[b].box || save.rec[a].due - save.rec[b].due;
  due.sort(byBox);
  later.sort(byBox);
  return [...due, ...later].map((id) => ITEMS.find((item) => item.id === id) as Item);
}

function pickNew(pool: Item[], n: number, save: Save, rnd: () => number): Item[] {
  const unseen = pool.filter((item) => !save.rec[item.id]);
  const seen = pool.filter((item) => save.rec[item.id] && !save.rec[item.id].miss);
  const out: Item[] = [];
  for (const item of unseen) {
    if (out.length >= n) break;
    out.push(item);
  }
  const weak = seen.filter((item) => save.rec[item.id].box < 3).sort((a, b) => save.rec[a.id].box - save.rec[b.id].box);
  for (const item of weak) {
    if (out.length >= n) break;
    out.push(item);
  }
  for (const item of shuffled(seen, rnd)) {
    if (out.length >= n) break;
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

function withTips(items: { item: Item; review: boolean }[], mode: Mode, save: Save): Step[] {
  const steps: Step[] = [];
  const shown = new Set<string>();
  for (const entry of items) {
    const unitId = entry.item.u;
    if (!entry.review && !shown.has(unitId)) {
      shown.add(unitId);
      const unitTips = TIPS.map((tip, index) => ({ tip, index })).filter((entryTip) => entryTip.tip.u === unitId);
      const unseenTips = unitTips.filter((entryTip) => !save.tips[unitId + ":" + entryTip.index]);
      const isNew = !ITEMS.some((item) => item.u === unitId && save.rec[item.id]);
      const pick = mode === "unit" || isNew ? unseenTips.slice(0, 2) : unseenTips.slice(0, 1);
      for (const entryTip of pick) steps.push({ kind: "tip", tip: entryTip.tip, idx: entryTip.index });
    }
    steps.push({ kind: "q", item: entry.item, review: entry.review });
  }
  return steps;
}

export function buildSteps(mode: Mode, unit: string | undefined, save: Save, rnd: () => number = Math.random): Step[] | null {
  const n = mode === "challenge" ? 12 : 5;
  let chosen: { item: Item; review: boolean }[] = [];
  if (mode === "review") {
    const waiting = dueReviews(save);
    if (waiting.length === 0) return null;
    chosen = waiting.slice(0, Math.min(10, waiting.length)).map((item) => ({ item, review: true }));
  } else if (mode === "unit" && unit) {
    const pool = ITEMS.filter((item) => item.u === unit);
    const rev = pool.filter((item) => save.rec[item.id]?.miss);
    const revs = shuffled(rev, rnd).slice(0, 2);
    const rest = pickNew(
      pool.filter((item) => !revs.includes(item)),
      5 - revs.length,
      save,
      rnd,
    );
    chosen = shuffled(
      [...revs.map((item) => ({ item, review: true })), ...rest.map((item) => ({ item, review: false }))],
      rnd,
    );
  } else {
    const revs = dueReviews(save).slice(0, mode === "challenge" ? 3 : 2);
    const frontier = frontierIndex(save);
    const allowed = UNITS.filter((_, index) => index <= frontier + 1).map((entry) => entry.id);
    let pool = ITEMS.filter((item) => allowed.includes(item.u) && !revs.includes(item) && !save.rec[item.id]?.miss);
    if (pool.length < n) pool = ITEMS.filter((item) => !revs.includes(item));
    const fresh = pickNew(pool, n - revs.length, save, rnd);
    const news = fresh.map((item) => ({ item, review: false }));
    news.sort((a, b) => UNITS.findIndex((entry) => entry.id === a.item.u) - UNITS.findIndex((entry) => entry.id === b.item.u));
    chosen = [...news, ...revs.map((item) => ({ item, review: true }))];
  }
  return withTips(chosen, mode, save);
}

export function applyAnswer(save: Save, item: Item, ok: boolean, gained: number, todayNumber = dayNum(today())): Save {
  const prev = save.rec[item.id] || { box: 0, due: todayNumber, seen: 0, right: 0, wrong: 0, miss: false };
  let box = prev.box;
  let miss = prev.miss;
  if (ok) {
    box = Math.min(4, prev.box + 1);
    if (box >= 2) miss = false;
  } else {
    box = 0;
    miss = true;
  }
  const due = ok ? todayNumber + BOX_DAYS[box] : todayNumber + 1;
  return {
    ...save,
    xp: save.xp + gained,
    rec: {
      ...save.rec,
      [item.id]: {
        box,
        due,
        seen: prev.seen + 1,
        right: prev.right + (ok ? 1 : 0),
        wrong: prev.wrong + (ok ? 0 : 1),
        miss,
      },
    },
  };
}

export function markTip(save: Save, unitId: string, index: number): Save {
  return { ...save, tips: { ...save.tips, [unitId + ":" + index]: true } };
}

export function conclude(before: Save, session: Session, day = today()): { save: Save; finished: Finished } {
  const total = session.results.length;
  const correct = session.results.filter((result) => result.ok).length;
  const perfect = total > 0 && correct === total;
  let bonus = 0;
  if (session.mode === "challenge") bonus += 20;
  if (perfect) bonus += 10;
  let streak = before.streak;
  let streakUp = false;
  if (before.lastDay !== day) {
    streak = before.lastDay === shiftDay(day, -1) ? before.streak + 1 : 1;
    streakUp = true;
  }
  const prevDay = before.days[day] || { n: 0, xp: 0 };
  const xp = before.xp + bonus;
  const save: Save = {
    ...before,
    xp,
    sessions: before.sessions + 1,
    perfect: before.perfect + (perfect ? 1 : 0),
    streak,
    best: Math.max(before.best, streak),
    lastDay: day,
    days: { ...before.days, [day]: { n: prevDay.n + 1, xp: prevDay.xp + session.earned + bonus } },
  };
  const missed = session.results
    .filter((result) => !result.ok)
    .map((result) => ITEMS.find((item) => item.id === result.id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  return {
    save,
    finished: {
      mode: session.mode,
      total,
      correct,
      earned: session.earned,
      bonus,
      perfect,
      streak,
      streakUp,
      levelUp: levelOf(xp) > levelOf(session.startedXp),
      level: levelOf(xp),
      missed,
    },
  };
}

export function challengeDue(save: Save): boolean {
  return (save.sessions + 1) % 4 === 0;
}
