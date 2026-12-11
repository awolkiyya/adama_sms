
"use client";

import * as React from "react";

const MOBILE_BREAKPOINT = 768;

const MEDIA_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

/**
 * Subscribe to viewport media query changes.
 */
function subscribe(onChange: () => void) {
  const mediaQuery = window.matchMedia(MEDIA_QUERY);

  mediaQuery.addEventListener("change", onChange);

  return () => {
    mediaQuery.removeEventListener("change", onChange);
  };
}

/**
 * Get the current mobile viewport state.
 */
function getSnapshot(): boolean {
  return window.matchMedia(MEDIA_QUERY).matches;
}

/**
 * Server-side snapshot.
 *
 * Defaults to desktop during SSR to ensure
 * consistent server and initial client rendering.
 */
function getServerSnapshot(): boolean {
  return false;
}

export function useIsMobile(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
}
