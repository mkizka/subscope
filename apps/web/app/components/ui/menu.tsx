import { type ReactNode, useId } from "react";

import { Button } from "./button";

export const menuItemClass =
  "flex w-full items-center gap-2 px-4 py-2 text-left text-label hover:bg-surface-2";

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
  return (
    <>
      {renderTrigger({ popoverTarget: id, style: { anchorName: anchor } })}
      <div
        id={id}
        popover="auto"
        className="
          m-0 min-w-40 pop-in rounded-xl border border-line bg-surface py-1
          text-ink shadow-lg
        "
        style={{
          positionAnchor: anchor,
          positionArea: `${placement} span-${align === "right" ? "left" : "right"}`,
          positionTryFallbacks: "flip-inline",
          transformOrigin: `${placement === "top" ? "bottom" : "top"} ${align}`,
        }}
        onClick={(e) => e.currentTarget.hidePopover()}
      >
        {children}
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
