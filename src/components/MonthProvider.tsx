"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { currentMonth } from "@/lib/constants";

const MonthContext = createContext<{ month: string; setMonth: (m: string) => void }>({
  month: currentMonth(),
  setMonth: () => {},
});

const KEY = "meal-manager:month";

export function MonthProvider({ children }: { children: React.ReactNode }) {
  const [month, setMonthState] = useState(currentMonth);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved month after hydration
      if (saved && /^\d{4}-\d{2}$/.test(saved)) setMonthState(saved);
    } catch {}
  }, []);

  const setMonth = (m: string) => {
    setMonthState(m);
    try {
      localStorage.setItem(KEY, m);
    } catch {}
  };

  return <MonthContext.Provider value={{ month, setMonth }}>{children}</MonthContext.Provider>;
}

export const useMonth = () => useContext(MonthContext);
