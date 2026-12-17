import { unitName } from "./data";
import type { Finished } from "./types";

const COLORS = ["#3ddc84", "#f0b429", "#7fd1ae", "#e7f0ea", "#0e7a45", "#ffd36e"];

export function DoneScreen({
  finished,
  onHome,
  onAgain,
}: {
  finished: Finished;
  onHome: () => void;
  onAgain: () => void;
}) {
  const pct = finished.total ? Math.round((finished.correct / finished.total) * 100) : 0;
  const title = finished.perfect ? "Perfect session!" : pct >= 60 ? "Session complete!" : "Good reps!";
  const mark = finished.perfect ? "🏆" : pct >= 60 ? "🎉" : "💪";
  return (
    <div className="app done">
      <div className="confetti-layer" aria-hidden="true">
        {Array.from({ length: 28 }, (_, index) => (
          <span
            key={index}
            className="confetti"
            style={{
              left: (index * 37) % 100 + "%",
              background: COLORS[index % COLORS.length],
              animationDelay: (index % 7) * 0.12 + "s",
            }}
          />
        ))}
      </div>
      <div className="pop center">
        <div className="celebrate">{mark}</div>
        <h1 className="h1">{title}</h1>
        <p className="muted">
          {finished.perfect
            ? "Every answer right. That's how an edge gets built."
            : "Every rep counts. Missed ones will come back for review."}
        </p>
      </div>
      <div className="stats">
        <div className="card stat">
          <div aria-hidden="true">⚡</div>
          <div className="value">+{finished.earned + finished.bonus}</div>
          <div className="name">XP</div>
        </div>
        <div className="card stat">
          <div aria-hidden="true">🎯</div>
          <div className="value">
            {finished.correct}/{finished.total}
          </div>
          <div className="name">Correct</div>
        </div>
        <div className="card stat">
          <div aria-hidden="true">🔥</div>
          <div className="value">{finished.streak}</div>
          <div className="name">{finished.streakUp ? "Streak +1" : "Day streak"}</div>
        </div>
      </div>
      {finished.bonus > 0 ? (
        <div className="card bonus">
          Bonus +{finished.bonus} XP{finished.mode === "challenge" ? " · Challenge" : ""}
          {finished.perfect ? " · perfect" : ""}
        </div>
      ) : null}
      {finished.levelUp ? <div className="card levelup">Level up. You're level {finished.level}</div> : null}
      {finished.missed.length > 0 ? (
        <div className="card">
          <div className="label" style={{ marginBottom: 8 }}>
            To review later
          </div>
          {finished.missed.map((item) => (
            <div key={item.id} className="miss-list">
              <span className="muted">{unitName(item.u)} · </span>
              {item.q}
            </div>
          ))}
        </div>
      ) : null}
      <button type="button" className="btn btn-primary" onClick={onHome}>
        Continue
      </button>
      <button type="button" className="btn btn-quiet" onClick={onAgain}>
        One more Quick 5
      </button>
    </div>
  );
}
