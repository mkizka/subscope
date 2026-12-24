import { clsx } from "clsx";
import type { ReactNode } from "react";

type Props = {
  variant?: "count" | "status" | "danger";
  children: ReactNode;
};

export function Badge({ variant = "status", children }: Props) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 text-caption",
        variant === "count" && "bg-sky text-on-sky",
        variant === "status" && "bg-groove text-muted",
        variant === "danger" && "bg-groove text-danger",
      )}
    >
      {children}
    </span>
  );
}
