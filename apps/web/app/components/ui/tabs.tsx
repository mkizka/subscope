import { clsx } from "clsx";
import { useRef } from "react";
import { Link } from "react-router";

import { useHydrated } from "@/app/lib/use-hydrated";

type Props = {
  tabs: {
    to?: string;
    label: string;
    selected: boolean;
    onClick?: () => void;
  }[];
  onFrame?: boolean;
};

export function Tabs({ tabs, onFrame }: Props) {
  const hydrated = useHydrated();
  const selectedIndex = tabs.findIndex(({ selected }) => selected);
  return (
    <div
      className={clsx(
        "w-full scrollbar-none overflow-x-auto rounded-full p-1",
        onFrame
          ? `
            bg-frame-2
            lg:bg-groove
          `
          : "bg-groove",
      )}
    >
      <div className="relative w-max min-w-full">
        <span
          aria-hidden
          className={clsx(
            `
              absolute inset-y-0 left-0 rounded-full duration-200 ease-out
              motion-safe:transition-transform
            `,
            onFrame
              ? `
                bg-sky
                lg:bg-brand
              `
              : "bg-brand",
          )}
          style={{
            width: `${100 / tabs.length}%`,
            transform: `translateX(${selectedIndex * 100}%)`,
          }}
        />
        <div role="tablist" className="grid auto-cols-fr grid-flow-col">
          {tabs.map(({ to, label, selected, onClick }) => {
            const className = clsx(
              `
                relative flex h-10 items-center justify-center rounded-full px-4
                text-label font-bold
              `,
              onFrame
                ? selected
                  ? `
                    text-on-sky
                    lg:text-on-brand
                  `
                  : `
                    text-on-frame
                    lg:text-muted
                  `
                : selected
                  ? "text-on-brand"
                  : "text-muted",
            );
            return to === undefined ? (
              <button
                key={label}
                type="button"
                disabled={!hydrated}
                onClick={onClick}
                role="tab"
                aria-selected={selected}
                className={className}
              >
                {label}
              </button>
            ) : (
              <Link
                key={to}
                to={to}
                role="tab"
                aria-selected={selected}
                className={className}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function StickyTabs({ tabs }: Pick<Props, "tabs">) {
  const startRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const scrollToStart = () => {
    const start = startRef.current;
    const bar = barRef.current;
    if (!start || !bar) return;
    const stuck =
      bar.getBoundingClientRect().top > start.getBoundingClientRect().top;
    if (stuck) start.scrollIntoView();
  };
  return (
    <>
      <div
        ref={startRef}
        className="
          scroll-mt-16
          lg:scroll-mt-(--header-bottom)
        "
      />
      <div
        ref={barRef}
        className="
          sticky top-(--header-bottom) z-raised border-b border-line bg-surface
          px-4 py-3 transition-[top]
          lg:px-6
        "
      >
        <Tabs
          tabs={tabs.map((tab) => ({
            ...tab,
            onClick: () => {
              if (!tab.selected) scrollToStart();
              tab.onClick?.();
            },
          }))}
        />
      </div>
    </>
  );
}
