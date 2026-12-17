import { describe, expect, it } from "vitest";
import { ITEMS, TIPS, UNITS } from "./data";
import {
  applyAnswer,
  buildSteps,
  conclude,
  dayNum,
  emptySave,
  isCorrect,
  levelOf,
  looseEq,
  shiftDay,
  xpGain,
} from "./engine";
import type { Item, Session } from "./types";

const blank = { picked: null, blanks: [] as string[], typed: "", order: [] as number[], typedMode: false };

describe("catalog", () => {
  it("keeps the full verified set", () => {
    expect(UNITS).toHaveLength(16);
    expect(TIPS.length).toBeGreaterThanOrEqual(32);
    expect(ITEMS.length).toBeGreaterThanOrEqual(249);
    expect(new Set(ITEMS.map((item) => item.id)).size).toBe(ITEMS.length);
  });
});

describe("answers", () => {
  it("ignores spacing and quote style", () => {
    expect(looseEq("f'{title:^20}'", 'f"{title:^20}"')).toBe(true);
    expect(looseEq("  result = [x * x for x in nums] ", "result=[x*xforxinnums]")).toBe(true);
    expect(looseEq("for", "if")).toBe(false);
  });

  it("grades each question kind", () => {
    const mc: Item = { id: "x-1", u: "comp", k: "mc", q: "q", opts: ["a", "b"], ans: "b", why: "w", hint: "h" };
    expect(isCorrect(mc, { ...blank, picked: 1 })).toBe(true);
    expect(isCorrect(mc, { ...blank, picked: 0 })).toBe(false);

    const fill: Item = { id: "x-2", u: "comp", k: "fill", q: "q", code: "a ___ ___", ans: "for;;if", chips: ["for", "if"], why: "w", hint: "h" };
    expect(isCorrect(fill, { ...blank, blanks: ["for", "if"] })).toBe(true);
    expect(isCorrect(fill, { ...blank, typedMode: true, typed: "for if" })).toBe(true);
    expect(isCorrect(fill, { ...blank, typedMode: true, typed: "for while" })).toBe(false);

    const bug: Item = { id: "x-3", u: "comp", k: "bug", q: "q", lines: ["a", "b", "c"], ans: "2", why: "w", hint: "h" };
    expect(isCorrect(bug, { ...blank, picked: 1 })).toBe(true);
    expect(isCorrect(bug, { ...blank, picked: 0 })).toBe(false);

    const order: Item = { id: "x-4", u: "comp", k: "order", q: "q", lines: ["a", "b"], why: "w", hint: "h" };
    expect(isCorrect(order, { ...blank, order: [0, 1] })).toBe(true);
    expect(isCorrect(order, { ...blank, order: [1, 0] })).toBe(false);
  });

  it("charges a hint only on a correct answer", () => {
    expect(xpGain(true, false, false)).toBe(10);
    expect(xpGain(true, true, false)).toBe(12);
    expect(xpGain(true, false, true)).toBe(8);
    expect(xpGain(false, true, true)).toBe(0);
  });
});

describe("progress", () => {
  it("moves calendar days and levels", () => {
    expect(shiftDay("2026-01-01", -1)).toBe("2025-12-31");
    expect(levelOf(0)).toBe(1);
    expect(levelOf(99)).toBe(1);
    expect(levelOf(100)).toBe(2);
    expect(dayNum("2026-01-02") - dayNum("2026-01-01")).toBe(1);
  });

  it("keeps a miss until it is answered right twice", () => {
    const item = ITEMS[0];
    const day = dayNum("2026-12-17");
    let save = emptySave();
    save = applyAnswer(save, item, false, 0, day);
    expect(save.rec[item.id].miss).toBe(true);
    expect(save.rec[item.id].box).toBe(0);
    save = applyAnswer(save, item, true, 10, day);
    expect(save.rec[item.id].box).toBe(1);
    expect(save.rec[item.id].miss).toBe(true);
    save = applyAnswer(save, item, true, 12, day);
    expect(save.rec[item.id].box).toBe(2);
    expect(save.rec[item.id].miss).toBe(false);
    expect(save.xp).toBe(22);
  });

  it("adds challenge and perfect bonuses once, on top of earned XP", () => {
    const session: Session = {
      mode: "challenge",
      steps: [],
      pos: 0,
      results: [{ id: ITEMS[0].id, ok: true, review: false }],
      earned: 10,
      startedXp: 0,
    };
    const before = { ...emptySave(), xp: 10 };
    const { save, finished } = conclude(before, session, "2026-12-17");
    expect(save.xp).toBe(40);
    expect(finished.bonus).toBe(30);
    expect(finished.perfect).toBe(true);
    expect(finished.streakUp).toBe(true);
    expect(finished.levelUp).toBe(false);
    expect(save.days["2026-12-17"].xp).toBe(40);
  });

  it("opens a fresh quick session with new material and a tip", () => {
    const steps = buildSteps("quick", undefined, emptySave(), () => 0.1);
    expect(steps).not.toBeNull();
    expect(steps![0].kind).toBe("tip");
    expect(steps!.filter((step) => step.kind === "q")).toHaveLength(5);
  });
});
