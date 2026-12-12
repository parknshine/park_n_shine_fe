"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import type { SiteBookingTheme } from "@/features/customer/types";

const THEME_VARS = [
  ["--primary", "primary"],
  ["--ring", "primary"],
  ["--primary-bright", "primaryBright"],
  ["--background", "background"],
] as const;

/** Applies a site theme over the default booking colors. Null fields stay default. */
export function BookingTheme({
  theme,
  children,
}: Readonly<{
  theme?: SiteBookingTheme | null;
  children: ReactNode;
}>) {
  const primary = theme?.primary ?? "";
  const primaryBright = theme?.primaryBright ?? "";
  const background = theme?.background ?? "";

  useEffect(() => {
    const root = document.documentElement;
    const previous = new Map<string, string>();
    const values = { primary, primaryBright, background };
    for (const [cssVar, key] of THEME_VARS) {
      const value = values[key];
      if (!value) continue;
      previous.set(cssVar, root.style.getPropertyValue(cssVar));
      root.style.setProperty(cssVar, value);
    }
    return () => {
      for (const [cssVar] of THEME_VARS) {
        if (!previous.has(cssVar)) continue;
        const prior = previous.get(cssVar);
        if (prior) root.style.setProperty(cssVar, prior);
        else root.style.removeProperty(cssVar);
      }
    };
  }, [primary, primaryBright, background]);

  return children;
}
