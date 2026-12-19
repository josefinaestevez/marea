"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { currentSection } from "@/lib/jump-to";
import { jumpToCopy, type JumpSection } from "@/lib/jump-to-copy";

/** A section the bar can jump to: the id of its heading (or, for the wheel, its box) and which section it is. */
export type JumpTarget = { id: string; section: JumpSection };

type Shown = { id: string; short: string; long: string };

/** Space between the bar (or the top of the window) and a section's heading after a jump. */
const GAP = 16;

/** The heading's own text, for the list on wide screens; a box without a heading (the wheel) uses the short name. */
function longLabel(element: Element, short: string): string {
  return /^H[1-6]$/.test(element.tagName) ? element.textContent?.trim() || short : short;
}

/** The element's top on screen; inside a closed fold (Go deeper), the outermost closed fold's top. */
function visibleTop(element: Element): number {
  let shown = element;
  for (let fold = element.parentElement?.closest("details"); fold; fold = fold.parentElement?.closest("details")) {
    if (!fold.open) shown = fold;
  }
  return shown.getBoundingClientRect().top;
}

/**
 * A jump-to bar for a long reading (#313): on a phone, a row of chips pinned to the top of the window, which scrolls
 * sideways; on a wide screen, an "On this page" list in the space to the left of the reading. Both mark the section
 * being read. A jump into a closed Go deeper opens it first. Only the targets on the page show, in the order given
 * (the order of the page), and the bar needs at least two.
 */
export default function JumpTo({
  targets,
  className,
  children,
}: {
  /** Kept the same between renders (a constant or memoized), as the bar measures again when they change. */
  targets: readonly JumpTarget[];
  /** For the box around the reading itself (e.g. its spacing). */
  className?: string;
  children: ReactNode;
}) {
  const { language } = useLanguage();
  const copy = jumpToCopy[language];
  const scope = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState<Shown[]>([]);
  const [current, setCurrent] = useState<string | null>(null);

  const find = useCallback((id: string) => scope.current?.querySelector(`#${CSS.escape(id)}`) ?? null, []);

  /** Where a section's heading should land: under the chips when they show (phones), otherwise near the top. */
  const line = useCallback(() => {
    const bar = chips.current;
    return (bar && bar.offsetParent !== null ? bar.getBoundingClientRect().height : 0) + GAP;
  }, []);

  // Which targets are on the page and which one is being read, again on every scroll, resize and change below.
  const measure = useCallback(() => {
    const found = targets.flatMap(({ id, section }) => {
      const element = find(id);
      if (!element) return [];
      const short = copy.sections[section];
      return [{ id, short, long: longLabel(element, short), element }];
    });
    setShown((before) => {
      const next = found.map(({ id, short, long }) => ({ id, short, long }));
      return JSON.stringify(before) === JSON.stringify(next) ? before : next;
    });
    const root = document.documentElement;
    const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    const index = currentSection(
      found.map(({ element }) => visibleTop(element)),
      line() + 1,
      atEnd
    );
    setCurrent(index < 0 ? null : found[index].id);
  }, [targets, find, copy, line]);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Sections that load later, folds opened or closed, and the wheel switched to the table.
    const observer = new MutationObserver(schedule);
    if (scope.current) {
      observer.observe(scope.current, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    }
    // A fold's "toggle" event doesn't bubble; capture it on the way down.
    scope.current?.addEventListener("toggle", schedule, true);
    const node = scope.current;
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      node?.removeEventListener("toggle", schedule, true);
    };
  }, [measure]);

  // Keeps the current chip in view in the sideways row.
  useEffect(() => {
    const list = row.current;
    const chip = current ? list?.querySelector<HTMLElement>(`[data-jump="${CSS.escape(current)}"]`) : null;
    if (!list || !chip || list.offsetParent === null) return;
    const left = chip.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + chip.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: Math.max(0, left - (list.clientWidth - chip.offsetWidth) / 2) });
    }
  }, [current]);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = find(id);
    if (!target) return;
    event.preventDefault();
    // Opens the folds it's in (Go deeper), so there's something to land on.
    for (let fold = target.parentElement?.closest("details"); fold; fold = fold.parentElement?.closest("details")) {
      fold.open = true;
    }
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - line(),
        behavior: reduce ? "auto" : "smooth",
      });
      // Focus follows, so the keyboard and screen readers carry on from the section.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      (target as HTMLElement).focus({ preventScroll: true });
    });
  };

  const bar = shown.length > 1;
  return (
    <div ref={scope} className="relative">
      {bar && (
        <>
          <nav
            ref={chips}
            // Under the results bar's menus (z-20), which can hang down over it.
            aria-label={copy.label}
            className="sticky top-0 z-10 -mx-4 mb-6 border-b border-accent/10 bg-surface/95 backdrop-blur-sm xl:hidden"
          >
            <ul ref={row} className="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]">
              {shown.map(({ id, short }) => (
                <li key={id} className="shrink-0">
                  <a
                    href={`#${id}`}
                    data-jump={id}
                    aria-current={current === id ? "location" : undefined}
                    onClick={(event) => jump(event, id)}
                    className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full border border-accent/20 px-3 font-text text-sm text-text-secondary hover:text-text focus-ring aria-[current]:border-accent aria-[current]:bg-accent/15 aria-[current]:text-text"
                  >
                    {short}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {/* Beside the reading, as tall as it, so the list stays in view all the way down. */}
          <div className="absolute inset-y-0 right-full mr-12 hidden w-44 xl:block">
            <nav aria-label={copy.label} className="sticky top-8">
              <p className="mb-3 font-text text-xs font-medium uppercase tracking-widest text-text-muted">
                {copy.label}
              </p>
              <ul className="border-l border-accent/15 font-text text-sm">
                {shown.map(({ id, long }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      aria-current={current === id ? "location" : undefined}
                      onClick={(event) => jump(event, id)}
                      className="-ml-px block border-l-2 border-transparent py-1.5 pl-3.5 leading-snug text-text-muted hover:text-text focus-ring aria-[current]:border-accent aria-[current]:text-text"
                    >
                      {long}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </>
      )}
      <div className={className}>{children}</div>
    </div>
  );
}
