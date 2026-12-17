import { useEffect, useState } from "react";
import { ITEMS, TIPS, UNITS, unitName } from "./data";
import {
  challengeDue,
  countOf,
  frontierIndex,
  liveStreak,
  levelOf,
  masteredAll,
  masteredOf,
  reviewItems,
  shiftDay,
  today,
} from "./engine";
import type { Mode, Save, Unit } from "./types";
import { Bar, TipCard } from "./ui";

type Props = {
  save: Save;
  persistOk: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onStart: (mode: Mode, unit?: string) => void;
  onReset: () => void;
};

export function Home({ save, persistOk, theme, onToggleTheme, onStart, onReset }: Props) {
  const [unitView, setUnitView] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [standalone, setStandalone] = useState(true);
  const streak = liveStreak(save);
  const level = levelOf(save.xp);
  const intoLevel = save.xp % 100;
  const due = challengeDue(save);
  const waiting = reviewItems(save).length;
  const frontier = frontierIndex(save);
  const todayStats = save.days[today()] || { n: 0, xp: 0 };

  useEffect(() => {
    const ios = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const media = window.matchMedia("(display-mode: standalone)");
    const sync = () => setStandalone(media.matches || ios);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    document.body.style.overflow = unitView ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [unitView]);

  return (
    <div className="app home">
      <header className="header">
        <div>
          <h1 className="h1">Code Practice</h1>
          <div className="tagline">Tiny reps. Big progress.</div>
        </div>
        <div className="pills">
          <div className="pill" title="Day streak">
            <span className={streak > 0 ? "flame" : "dim"} aria-hidden="true">
              🔥
            </span>
            <b>{streak}</b>
          </div>
          <div className="pill" title="XP">
            <span aria-hidden="true">⚡</span>
            <b>{save.xp}</b>
          </div>
          <button
            type="button"
            className="theme-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      <section className="card">
        <div className="card split">
          <span style={{ fontWeight: 700 }}>Level {level}</span>
          <span className="muted small">
            {intoLevel}/100 XP
          </span>
        </div>
        <Bar value={intoLevel / 100} />
        <div className="meta">
          <span>
            Today: {todayStats.n} {todayStats.n === 1 ? "session" : "sessions"}
          </span>
          <span>
            Mastered {masteredAll(save)}/{ITEMS.length}
          </span>
        </div>
      </section>

      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={() => onStart("quick")}>
          Quick 5 <span className="soft">· about 3 min</span>
        </button>
        <button type="button" className={due ? "btn btn-gold" : "btn btn-quiet"} onClick={() => onStart("challenge")}>
          Challenge 12 <span className="soft">· +20 bonus XP</span>
          {due ? <span> · ready!</span> : null}
        </button>
        {waiting > 0 ? (
          <button type="button" className="btn btn-quiet" onClick={() => onStart("review")}>
            Review mistakes <span className="soft">· {waiting} waiting</span>
          </button>
        ) : null}
      </div>

      <section>
        <div className="label" style={{ margin: "6px 2px 8px" }}>
          Your path
        </div>
        <div className="path">
          {UNITS.map((unit, index) => {
            const mastered = masteredOf(save, unit.id);
            const total = countOf(unit.id);
            const done = total > 0 && mastered === total;
            return (
              <button
                type="button"
                key={unit.id}
                className={index === frontier ? "path-row here" : "path-row"}
                onClick={() => setUnitView(unit.id)}
              >
                <span className="rail">
                  <span className={done ? "node done" : "node"} aria-hidden="true">
                    {done ? "✓" : unit.icon}
                  </span>
                </span>
                <span className="path-body">
                  <span className="path-title">
                    <span>
                      {unit.n}. {unit.name}
                    </span>
                    <span>
                      {mastered}/{total}
                    </span>
                  </span>
                  <span className="path-blurb">
                    {index === frontier ? "You are here · " : ""}
                    {unit.blurb}
                  </span>
                  <Bar value={total ? mastered / total : 0} tone={done ? "good" : "accent"} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <WeekStrip save={save} />

      {!standalone ? (
        <p className="footer">
          On iPhone, open this in Safari, tap Share, then Add to Home Screen. After the first load it works offline.
        </p>
      ) : null}

      <p className="footer">
        {persistOk ? "Progress is saved on this device." : "This browser isn't saving progress, so it lasts until the page closes."}{" "}
        {confirmReset ? (
          <>
            <button
              type="button"
              className="text-btn danger"
              onClick={() => {
                onReset();
                setConfirmReset(false);
              }}
            >
              Yes, reset
            </button>
            {" · "}
            <button type="button" className="text-btn" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className="text-btn" onClick={() => setConfirmReset(true)}>
            Reset progress
          </button>
        )}
      </p>

      {unitView ? (
        <UnitSheet
          id={unitView}
          save={save}
          onClose={() => setUnitView(null)}
          onStart={() => {
            setUnitView(null);
            onStart("unit", unitView);
          }}
        />
      ) : null}
    </div>
  );
}

function WeekStrip({ save }: { save: Save }) {
  const current = today();
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) days.push(shiftDay(current, -i));
  const names = ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <section className="card">
      <div className="label">Last 7 days</div>
      <div className="week-days">
        {days.map((day) => {
          const [y, m, d] = day.split("-").map(Number);
          const weekday = new Date(y, m - 1, d).getDay();
          const on = Boolean(save.days[day]);
          return (
            <div key={day} className="day-col">
              <div className={["day-dot", on ? "on" : "", day === current ? "today" : ""].filter(Boolean).join(" ")}>
                {on ? "🔥" : ""}
              </div>
              <span className="day-name">{names[weekday]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function UnitSheet({ id, save, onClose, onStart }: { id: string; save: Save; onClose: () => void; onStart: () => void }) {
  const unit = UNITS.find((entry) => entry.id === id) as Unit;
  const tips = TIPS.filter((tip) => tip.u === id);
  const items = ITEMS.filter((item) => item.u === id);
  const mastered = masteredOf(save, id);
  const tried = items.filter((item) => save.rec[item.id]).length;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-head">
          <h2 id="unit-title">
            {unit.icon} {unit.name}
          </h2>
          <button type="button" className="btn btn-quiet btn-icon" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="muted small">
          {mastered} of {items.length} mastered · {tried} tried · {items.length} questions
        </div>
        <Bar value={items.length ? mastered / items.length : 0} tone={mastered === items.length ? "good" : "accent"} />
        <button type="button" className="btn btn-primary" onClick={onStart}>
          Practice this unit · 5 questions
        </button>
        {tips.length > 0 ? <div className="label">Tips</div> : null}
        <div className="tips">
          {tips.map((tip, index) => (
            <TipCard key={unitName(id) + index} tip={tip} />
          ))}
        </div>
      </div>
    </div>
  );
}
