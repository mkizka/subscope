import { useLayoutEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";

type Snapshot = { uri: string; post: DOMRect; page: DOMRect };

type Leaving = { move: "open" | "close" } & Snapshot;

let leaving: Leaving | undefined;
let shownPathname: string | undefined;
let swiping = false;
const swipingListeners = new Set<() => void>();

function setSwiping(value: boolean) {
  swiping = value;
  for (const listener of swipingListeners) listener();
}

export const useIsSwiping = () =>
  useSyncExternalStore(
    (listener) => {
      swipingListeners.add(listener);
      return () => swipingListeners.delete(listener);
    },
    () => swiping,
    () => false,
  );

function snapshot(element: HTMLElement, uri = ""): Snapshot | undefined {
  const page = element.closest("[data-page]");
  if (!page) return undefined;
  return {
    uri,
    post: element.getBoundingClientRect(),
    page: page.getBoundingClientRect(),
  };
}

function snapshotFocused() {
  const focused = document.querySelector<HTMLElement>(
    "[data-focused-post-uri]",
  );
  return focused
    ? snapshot(focused, focused.dataset.focusedPostUri)
    : undefined;
}

export function leaveForThread(row: HTMLElement) {
  const from = snapshot(row, row.dataset.postUri);
  if (from) leaving = { move: "open", ...from };
}

function snapshotVisibleRow(uri: string) {
  return [
    ...document.querySelectorAll<HTMLElement>(
      `[data-post-uri="${CSS.escape(uri)}"]`,
    ),
  ]
    .map((row) => snapshot(row, uri))
    .find(
      (row) => row && row.post.bottom > 0 && row.post.top < window.innerHeight,
    );
}

const inset = (page: DOMRect, area: DOMRect) =>
  [
    area.top - page.top,
    page.right - area.right,
    page.bottom - area.bottom,
    area.left - page.left,
  ]
    .map((value) => `${Math.max(value, 0)}px`)
    .join(" ");

function startMove(from?: Leaving) {
  const root = document.documentElement;
  root.dataset.move = "";
  if (!from) return;
  const to =
    from.move === "open" ? snapshotFocused() : snapshotVisibleRow(from.uri);
  if (to?.uri !== from.uri) return;
  const [row, focused] = from.move === "open" ? [from, to] : [to, from];
  const screen = new DOMRect(0, 0, root.clientWidth, window.innerHeight);
  root.style.setProperty("--move-y", `${row.post.top - focused.post.top}px`);
  root.style.setProperty("--move-post", inset(focused.page, focused.post));
  root.style.setProperty("--move-screen", inset(focused.page, screen));
  root.dataset.move = from.move;
}

export function listenPopState() {
  window.addEventListener("popstate", (e) => {
    const focused = snapshotFocused();
    if (e.hasUAVisualTransition) {
      setSwiping(true);
    } else if (focused) {
      leaving = { move: "close", ...focused };
    }
  });
}

export const useIsPageShown = () => useLocation().pathname === shownPathname;

export function usePostTransition() {
  const location = useLocation();

  useLayoutEffect(() => {
    const from = leaving;
    leaving = undefined;
    shownPathname = location.pathname;
    setSwiping(false);
    queueMicrotask(() => startMove(from));
  }, [location]);
}
