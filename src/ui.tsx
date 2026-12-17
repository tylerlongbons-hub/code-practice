import type { Tip } from "./types";

export function Bar({ value, tone = "accent" }: { value: number; tone?: "accent" | "good" }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <div className={tone === "good" ? "bar-fill good" : "bar-fill"} style={{ width: pct + "%" }} />
    </div>
  );
}

export function CodeBlock({ text, tint = false, wrap = false }: { text: string; tint?: boolean; wrap?: boolean }) {
  return <pre className={["code", tint ? "tint" : "", wrap ? "wrap" : ""].filter(Boolean).join(" ")}>{text}</pre>;
}

export function TipCard({ tip }: { tip: Tip }) {
  return (
    <article className="card tip">
      <h2>{tip.title}</h2>
      {tip.code ? <CodeBlock text={tip.code} /> : null}
      {tip.out ? (
        <div>
          <div className="label">Output</div>
          <CodeBlock text={tip.out} tint />
        </div>
      ) : null}
      <p className="note">{tip.note}</p>
    </article>
  );
}
