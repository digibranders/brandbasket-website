"use client";

import { useState, useSyncExternalStore, type ReactElement } from "react";
import { ErrorExperience } from "@/components/errors/ErrorExperience";
import { retryAfterCatch } from "@/components/errors/retry";

interface ErrorViewProps {
  readonly retry: () => void;
  readonly underNav: boolean;
}

function subscribeConnectivity(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function isOffline(): boolean {
  return !navigator.onLine;
}

function serverOffline(): boolean {
  return false;
}

/** Connectivity is a hint; arbitrary thrown values never become a claimed HTTP status. */
export function ErrorView({ retry, underNav }: ErrorViewProps): ReactElement {
  const offline = useSyncExternalStore(subscribeConnectivity, isOffline, serverOffline);
  const [catching, setCatching] = useState(false);
  // The offline scene has no basket to catch with, so it retries at once.
  const catchAndRetry = (): void => retryAfterCatch(retry, setCatching, offline || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return <ErrorExperience kind={offline ? "offline" : "unexpected"} retry={catchAndRetry} catching={catching} underNav={underNav} />;
}
