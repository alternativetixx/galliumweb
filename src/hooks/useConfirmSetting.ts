import { useEffect, useState } from "react";

const KEY = "admin_confirm_mode";
type Mode = "all" | "destructive" | "never";

export const useConfirmMode = (): [Mode, (m: Mode) => void] => {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem(KEY) as Mode) || "all");
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setMode(e.newValue as Mode);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const update = (m: Mode) => {
    localStorage.setItem(KEY, m);
    setMode(m);
  };
  return [mode, update];
};

/** Wrap an admin action with the confirmation rule. */
export const useGuardedAction = () => {
  const [mode] = useConfirmMode();
  return (kind: "save" | "destructive", run: () => void, ask: (run: () => void) => void) => {
    if (mode === "never") return run();
    if (mode === "destructive" && kind === "save") return run();
    ask(run);
  };
};
