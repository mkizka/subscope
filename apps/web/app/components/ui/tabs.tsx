import { clsx } from "clsx";
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useHydrated } from "@/app/lib/use-hydrated";

import { menuItemClass, PopoverMenu } from "./menu";

const MIN_TAB_WIDTH = 80;

type Props = {
  tabs: {
    to?: string;
    label: string;
    selected: boolean;
    onClick?: () => void;
  }[];
  onFrame?: boolean;
  collapsible?: boolean;
};

export function Tabs({ tabs, onFrame, collapsible }: Props) {
  const hydrated = useHydrated();
  const ref = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(tabs.length);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!collapsible || !element) return;
    const measure = () =>
      setCapacity(Math.floor(element.clientWidth / MIN_TAB_WIDTH));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [collapsible]);

  const collapsed = !!collapsible && capacity < tabs.length;
  const visibleTabs = collapsed ? tabs.slice(0, capacity - 1) : tabs;
  const hiddenTabs = tabs.slice(visibleTabs.length);
  const selectedHiddenTab = hiddenTabs.find(({ selected }) => selected);
  const columns = visibleTabs.length + (collapsed ? 1 : 0);
  const selectedIndex = selectedHiddenTab
    ? visibleTabs.length
    : visibleTabs.findIndex(({ selected }) => selected);
  const tabClass = (selected: boolean) =>
    clsx(
      `
        relative flex items-center justify-center rounded-full text-label
        font-bold
      `,
      !collapsible && "px-4",
      onFrame
        ? `
          h-7
          before:absolute before:inset-x-0 before:-inset-y-2.5
          lg:h-10
          lg:before:hidden
        `
        : "h-10",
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
  return (
    <div
      ref={ref}
      className={clsx(
        "w-full rounded-full",
        onFrame
          ? `
            bg-frame-2 p-0.5
            lg:bg-groove lg:p-1
          `
          : "scrollbar-none overflow-x-auto bg-groove p-1",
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
            width: `${100 / columns}%`,
            transform: `translateX(${selectedIndex * 100}%)`,
          }}
        />
        <div role="tablist" className="grid auto-cols-fr grid-flow-col">
          {visibleTabs.map(({ to, label, selected, onClick }) => {
            const className = tabClass(selected);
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
          {collapsed && (
            <PopoverMenu
              renderTrigger={(triggerProps) => (
                <button
                  type="button"
                  disabled={!hydrated}
                  role="tab"
                  aria-haspopup="true"
                  aria-selected={!!selectedHiddenTab}
                  className={tabClass(!!selectedHiddenTab)}
                  {...triggerProps}
                >
                  {selectedHiddenTab?.label ?? "その他"}
                  <ChevronDown className="size-4" />
                </button>
              )}
            >
              {hiddenTabs.map(({ label, onClick }) => (
                <button
                  key={label}
                  type="button"
                  className={menuItemClass}
                  onClick={onClick}
                >
                  {label}
                </button>
              ))}
            </PopoverMenu>
          )}
        </div>
      </div>
    </div>
  );
}

export function StickyTabs({
  tabs,
  collapsible,
}: Pick<Props, "tabs" | "collapsible">) {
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
          scroll-mt-12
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
          collapsible={collapsible}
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
