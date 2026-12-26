import { type ReactNode, type TouchEvent, useId, useRef } from "react";

import { Button } from "./button";

export const menuItemClass = `
  flex w-full items-center gap-3 px-6 py-3 text-left text-body
  hover:bg-surface-2
  max-lg:[&>svg]:size-5
  lg:gap-2 lg:px-4 lg:py-2 lg:text-label
`;

const SWIPE_CLOSE_DISTANCE = 60;

type TriggerProps = {
  popoverTarget: string;
  style: { anchorName: string };
};

type PopoverMenuProps = {
  renderTrigger: (props: TriggerProps) => ReactNode;
  align?: "left" | "right";
  placement?: "bottom" | "top";
  children: ReactNode;
};

export function PopoverMenu({
  renderTrigger,
  align = "right",
  placement = "bottom",
  children,
}: PopoverMenuProps) {
  const id = useId();
  const anchor = `--${id.replace(/[^\w-]/g, "")}`;
  const startYRef = useRef(0);
  const swipe = (e: TouchEvent<HTMLElement>) =>
    Math.max(0, (e.changedTouches[0]?.clientY ?? 0) - startYRef.current);
  const endSwipe = (e: TouchEvent<HTMLElement>) => {
    e.currentTarget.removeAttribute("style");
    if (e.type === "touchend" && swipe(e) > SWIPE_CLOSE_DISTANCE) {
      e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
    }
  };
  return (
    <>
      {renderTrigger({ popoverTarget: id, style: { anchorName: anchor } })}
      <div
        id={id}
        popover="auto"
        className="
          m-0 overflow-visible bg-transparent
          max-lg:sheet-in max-lg:size-full max-lg:max-h-none max-lg:max-w-none
          max-lg:touch-none max-lg:[position-area:none]!
          max-lg:backdrop:bg-black/40
          lg:pop-in
        "
        style={{
          positionAnchor: anchor,
          positionArea: `${placement} span-${align === "right" ? "left" : "right"}`,
          positionTryFallbacks: "flip-inline",
          transformOrigin: `${placement === "top" ? "bottom" : "top"} ${align}`,
        }}
        onClick={(e) => e.currentTarget.hidePopover()}
      >
        <div
          className="
            bg-surface text-ink
            max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0
            max-lg:rounded-t-3xl max-lg:pb-6
            lg:min-w-40 lg:rounded-xl lg:border lg:border-line lg:py-1
            lg:shadow-lg
          "
          onTouchStart={(e) => {
            startYRef.current = window.matchMedia("(width < 64rem)").matches
              ? (e.touches[0]?.clientY ?? 0)
              : Infinity;
          }}
          onTouchMove={(e) => {
            e.currentTarget.style.transition = "none";
            e.currentTarget.style.translate = `0 ${swipe(e)}px`;
          }}
          onTouchEnd={endSwipe}
          onTouchCancel={endSwipe}
        >
          <button
            type="button"
            aria-label="メニューを閉じる"
            className="
              flex h-8 w-full items-center justify-center
              lg:hidden
            "
          >
            <span className="h-1 w-8 rounded-full bg-line" />
          </button>
          {children}
        </div>
      </div>
    </>
  );
}

type Props = Pick<PopoverMenuProps, "placement" | "children"> & {
  label: string;
  trigger: ReactNode;
  size?: "md" | "sm";
  loading?: boolean;
};

export function Menu({
  label,
  trigger,
  size = "sm",
  loading,
  ...props
}: Props) {
  return (
    <PopoverMenu
      renderTrigger={(triggerProps) => (
        <Button
          type="button"
          variant="ghost"
          size={size}
          aria-label={label}
          loading={loading}
          {...triggerProps}
        >
          {!loading && trigger}
        </Button>
      )}
      {...props}
    />
  );
}
