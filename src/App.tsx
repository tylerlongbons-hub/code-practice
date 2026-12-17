import { useEffect, useState } from "react";
import { DoneScreen } from "./Done";
import { Home } from "./Home";
import { SessionScreen } from "./Session";
import {
  THEME_KEY,
  applyAnswer,
  buildSteps,
  conclude,
  dayNum,
  emptySave,
  loadSave,
  markTip,
  storeSave,
  today,
} from "./engine";
import type { Finished, Item, Mode, Save, Session } from "./types";

type ThemeChoice = "light" | "dark" | null;

function loadTheme(): ThemeChoice {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "light" || value === "dark") return value;
  } catch {
    /* private mode */
  }
  return null;
}

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function paintTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice) root.setAttribute("data-theme", choice);
  else root.removeAttribute("data-theme");
  const dark = (choice ?? systemTheme()) === "dark";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#101410" : "#f3f1ea");
}

export default function App() {
  const [save, setSave] = useState<Save>(() => loadSave());
  const [persistOk, setPersistOk] = useState(true);
  const [screen, setScreen] = useState<"home" | "session" | "done">("home");
  const [session, setSession] = useState<Session | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>(() => loadTheme());
  const theme = themeChoice ?? systemTheme();

  useEffect(() => {
    setPersistOk(storeSave(save));
  }, [save]);

  useEffect(() => {
    paintTheme(themeChoice);
  }, [themeChoice]);

  useEffect(() => {
    if (themeChoice) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => paintTheme(null);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themeChoice]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
    setThemeChoice(next);
  }

  function start(mode: Mode, unit?: string) {
    const steps = buildSteps(mode, unit, save);
    if (!steps) return;
    setSession({ mode, unit, steps, pos: 0, results: [], earned: 0, startedXp: save.xp });
    setScreen("session");
    window.scrollTo(0, 0);
  }

  function quit() {
    setScreen("home");
    setSession(null);
  }

  function onSolved(item: Item, ok: boolean, gained: number) {
    setSave((current) => applyAnswer(current, item, ok, gained, dayNum(today())));
    setSession((current) => {
      if (!current) return current;
      const step = current.steps[current.pos];
      const review = step?.kind === "q" ? step.review : false;
      return {
        ...current,
        earned: current.earned + gained,
        results: [...current.results, { id: item.id, ok, review }],
      };
    });
  }

  function onContinue() {
    if (!session) return;
    const step = session.steps[session.pos];
    const base = step?.kind === "tip" ? markTip(save, step.tip.u, step.idx) : save;
    if (session.pos + 1 >= session.steps.length) {
      const done = conclude(base, session);
      setSave(done.save);
      setFinished(done.finished);
      setSession(null);
      setScreen("done");
      window.scrollTo(0, 0);
      return;
    }
    if (base !== save) setSave(base);
    setSession({ ...session, pos: session.pos + 1 });
  }

  if (screen === "session" && session) {
    return (
      <SessionScreen
        session={session}
        sessions={save.sessions}
        onQuit={quit}
        onSolved={onSolved}
        onContinue={onContinue}
      />
    );
  }
  if (screen === "done" && finished) {
    return <DoneScreen finished={finished} onHome={() => setScreen("home")} onAgain={() => start("quick")} />;
  }
  return (
    <Home
      save={save}
      persistOk={persistOk}
      theme={theme}
      onToggleTheme={toggleTheme}
      onStart={start}
      onReset={() => setSave(emptySave())}
    />
  );
}
