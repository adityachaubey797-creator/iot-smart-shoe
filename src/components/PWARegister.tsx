"use client";

import { useEffect } from "react";

/**
 * Registers the service worker for PWA install support.
 * Renders nothing — drop into the root layout.
 */
export function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        console.log("SW registered, scope:", reg.scope);
      })
      .catch((err) => {
        console.warn("SW registration failed:", err);
      });
  }, []);

  return null;
}
