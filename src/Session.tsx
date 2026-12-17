import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { unitName } from "./data";
import {
  HINT_COST,
  PRAISE,
  canSubmit,
  correctText,
  isCorrect,
  isTyped,
  seeded,
  shuffled,
  xpGain,
} from "./engine";
import type { Item, Session as SessionState } from "./types";
import { Bar, CodeBlock, TipCard } from "./ui";

type Props = {
  session: SessionState;
  sessions: number;
  onQuit: () => void;
  onSolved: (item: Item, ok: boolean, gained: number) => void;
  onContinue: () => void;
};

export function SessionScreen({ session, sessions, onQuit, onSolved, onContinue }: Props) {
  const step = session.steps[session.pos];
  const progress = session.steps.length ? session.pos / session.steps.length : 0;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [session.pos]);
  if (!step) return null;
  return (
    <div className="app session">
      <header className="topbar">
        <button type="button" className="btn btn-quiet btn-icon" onClick={onQuit} aria-label="Quit">
          ✕
        </button>
        <Bar value={progress} tone="good" />
        <span className="earned">⚡ {session.earned}</span>
      </header>
      {step.kind === "tip" ? (
        <>
          <div className="pop stack">
            <div className="label">Quick tip · {unitName(step.tip.u)}</div>
            <TipCard tip={step.tip} />
          </div>
          <Dock>
            <button type="button" className="btn btn-primary" onClick={onContinue}>
              Got it
            </button>
          </Dock>
        </>
      ) : (
        <QuestionCard
          key={session.pos}
          item={step.item}
          review={step.review}
          sessions={sessions}
          nonce={session.pos + 1}
          onSolved={onSolved}
          onContinue={onContinue}
        />
      )}
    </div>
  );
}

function Dock({ tone, children }: { tone?: "good" | "bad"; children: ReactNode }) {
  return (
    <div className={tone ? `dock ${tone}` : "dock"}>
      <div className="dock-inner">{children}</div>
    </div>
  );
}

function QuestionCard({
  item,
  review,
  sessions,
  nonce,
  onSolved,
  onContinue,
}: {
  item: Item;
  review: boolean;
  sessions: number;
  nonce: number;
  onSolved: (item: Item, ok: boolean, gained: number) => void;
  onContinue: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [blanks, setBlanks] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const typedMode = isTyped(item, sessions);
  const seed = item.id + ":" + nonce;
  const chipOrder = useMemo(() => (item.chips ? shuffled(item.chips.map((_, index) => index), seeded(seed)) : []), [item, seed]);
  const lineOrder = useMemo(() => {
    if (!item.lines) return [];
    const next = shuffled(
      item.lines.map((_, index) => index),
      seeded(seed + "o"),
    );
    if (item.k === "order" && next.every((value, index) => value === index) && next.length > 1) next.push(next.shift() as number);
    return next;
  }, [item, seed]);
  const optOrder = useMemo(
    () => (item.opts ? shuffled(item.opts.map((_, index) => index), seeded(seed + "m")) : []),
    [item, seed],
  );
  const state = { picked, blanks, typed, order, typedMode };
  const ready = canSubmit(item, state);
  const kindLabel =
    item.k === "mc"
      ? "Pick one"
      : item.k === "bug"
        ? "Spot the bug · tap the bad line"
        : item.k === "order"
          ? "Put the lines in order · tap to add, tap again to remove"
          : item.k === "fill"
            ? typedMode
              ? "Fill in the blank · type it"
              : "Fill in the blank · tap the pieces"
            : "Type the answer";

  function check() {
    if (checked !== null || !canSubmit(item, state)) return;
    const ok = isCorrect(item, state);
    const gained = xpGain(ok, review, usedHint);
    setChecked(ok);
    onSolved(item, ok, gained);
  }

  function onTypeKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (checked === null) check();
    }
  }

  const gained = checked ? xpGain(true, review, usedHint) : 0;
  const praise = PRAISE[(item.id.length + nonce) % PRAISE.length];

  return (
    <>
    <div className="pop stack">
      <div className="row-between">
        <span className="label">{unitName(item.u)}</span>
        {review ? <span className="label review-flag">Review</span> : null}
      </div>
      <div className="prompt">{item.q}</div>
      <div className="muted small">{kindLabel}</div>
      {item.k === "fill" ? (
        typedMode ? (
          <CodeBlock text={item.code || ""} />
        ) : (
          <FillCode item={item} values={blanks} checked={checked} onClear={(index) => setBlanks((prev) => {
            const next = prev.slice();
            next[index] = "";
            return next;
          })} />
        )
      ) : item.code ? (
        <CodeBlock text={item.code} />
      ) : null}

      {showHint && checked === null ? (
        <div className="hint">
          {item.hint || "Take it one piece at a time."} <span className="muted">(−{HINT_COST} XP if correct)</span>
        </div>
      ) : null}

      {item.k === "mc" ? (
        <div className="options">
          {optOrder.map((optionIndex) => {
            const option = (item.opts || [])[optionIndex];
            const selected = picked === optionIndex;
            let mark = "";
            if (checked !== null) {
              if (option === item.ans) mark = "right";
              else if (selected) mark = "wrong";
            } else if (selected) mark = "selected";
            const mono = /[[\]{}()=<>:'"`|]|\n| {2}/.test(option);
            return (
              <button
                type="button"
                key={optionIndex}
                className={["option", mono ? "mono" : "", mark].filter(Boolean).join(" ")}
                onClick={() => checked === null && setPicked(optionIndex)}
              >
                {option}
              </button>
            );
          })}
        </div>
      ) : null}

      {item.k === "bug" ? (
        <div className="code lines">
          {(item.lines || []).map((line, index) => {
            const selected = picked === index;
            let mark = "";
            if (checked !== null) {
              if (index + 1 === Number(item.ans)) mark = "right";
              else if (selected) mark = "wrong";
            } else if (selected) mark = "selected";
            return (
              <button type="button" key={index} className={["bug-line", mark].filter(Boolean).join(" ")} onClick={() => checked === null && setPicked(index)}>
                <span className="lineno">{index + 1}</span>
                <span>{line}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {item.k === "order" ? (
        <div className="stack">
          <div className="code order-build">
            {order.length === 0 ? <span className="faint" style={{ fontFamily: "var(--sans)" }}>Tap lines below to build the code</span> : null}
            {order.map((lineIndex, position) => (
              <button
                type="button"
                key={position}
                className={["order-line", checked === null ? "" : lineIndex === position ? "right" : "wrong"].filter(Boolean).join(" ")}
                onClick={() => checked === null && setOrder((prev) => prev.filter((_, index) => index !== position))}
              >
                {(item.lines || [])[lineIndex]}
              </button>
            ))}
          </div>
          <div className="chips">
            {lineOrder.map((lineIndex) => {
              const used = order.includes(lineIndex);
              return (
                <button
                  type="button"
                  key={lineIndex}
                  className={used ? "chip used" : "chip"}
                  disabled={used || checked !== null}
                  onClick={() => setOrder((prev) => [...prev, lineIndex])}
                >
                  {(item.lines || [])[lineIndex]}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {item.k === "fill" && !typedMode ? (
        <div className="chips">
          {chipOrder.map((chipIndex) => {
            const chip = (item.chips || [])[chipIndex];
            const needed = (item.ans || "").split(";;").length;
            const usedCount = blanks.filter((blank) => blank === chip).length;
            const bankCount = (item.chips || []).filter((entry) => entry === chip).length;
            const used = usedCount >= bankCount;
            return (
              <button
                type="button"
                key={chipIndex}
                className={used ? "chip used" : "chip"}
                disabled={checked !== null || used}
                onClick={() => {
                  setBlanks((prev) => {
                    const next = prev.slice();
                    while (next.length < needed) next.push("");
                    const empty = next.findIndex((value) => !value);
                    if (empty >= 0) next[empty] = chip;
                    return next;
                  });
                }}
              >
                {chip}
              </button>
            );
          })}
        </div>
      ) : null}

      {item.k === "type" || (item.k === "fill" && typedMode) ? (
        <div className="stack">
          <textarea
            className={["field", checked === null ? "" : checked ? "right" : "wrong"].filter(Boolean).join(" ")}
            value={typed}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setTyped(event.target.value)}
            onKeyDown={onTypeKey}
            onFocus={(event) => {
              const el = event.currentTarget;
              window.setTimeout(() => el.scrollIntoView({ block: "center" }), 280);
            }}
            disabled={checked !== null}
            rows={2}
            placeholder={(item.ans || "").split(";;").length > 1 ? "Type the blanks in order, separated by a space" : "Type your answer"}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            enterKeyHint="done"
          />
          <div className="help">Spacing doesn't matter. ' and " both count.</div>
        </div>
      ) : null}
    </div>

      <Dock tone={checked === null ? undefined : checked ? "good" : "bad"}>
        {checked === null ? (
          <div className="hint-row">
            <button
              type="button"
              className="btn btn-quiet"
              style={{ width: 110, opacity: showHint ? 0.55 : 1 }}
              onClick={() => {
                setShowHint(true);
                setUsedHint(true);
              }}
            >
              Hint
            </button>
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={check}>
              Check
            </button>
          </div>
        ) : (
          <>
            <div className="feedback" aria-live="polite">
              <div className={checked ? "verdict good" : "verdict bad"}>
                {checked ? "✓ " + praise : "✗ Not quite"}{" "}
                {checked ? <span className="xp">+{gained} XP</span> : null}
              </div>
              {!checked || item.k === "order" ? (
                <div className="answer">
                  <span className="muted">Answer: </span>
                  <code>{correctText(item)}</code>
                </div>
              ) : null}
              <div>{item.why}</div>
              {!checked ? <div className="muted small">Saved to Review mistakes. It'll come back soon.</div> : null}
            </div>
            <button type="button" className={checked ? "btn btn-good" : "btn btn-bad"} onClick={onContinue}>
              Continue
            </button>
          </>
        )}
      </Dock>
    </>
  );
}

function FillCode({
  item,
  values,
  checked,
  onClear,
}: {
  item: Item;
  values: string[];
  checked: boolean | null;
  onClear: (index: number) => void;
}) {
  const parts = (item.code || "").split("___");
  const nodes: ReactNode[] = [];
  parts.forEach((part, index) => {
    nodes.push(<span key={"p" + index}>{part}</span>);
    if (index < parts.length - 1) {
      const value = values[index];
      const mark = checked === null ? "" : checked ? "right" : "wrong";
      nodes.push(
        <button
          type="button"
          key={"b" + index}
          className={["blank", value ? "filled" : "", mark].filter(Boolean).join(" ")}
          onClick={() => checked === null && onClear(index)}
        >
          {value || "\u00A0\u00A0\u00A0"}
        </button>,
      );
    }
  });
  return <div className="code wrap">{nodes}</div>;
}
