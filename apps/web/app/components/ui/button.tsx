import { clsx } from "clsx";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-brand font-bold text-on-brand hover:opacity-90",
  secondary: "border border-line bg-surface text-ink hover:bg-surface-2",
  ghost: "aspect-square hover:bg-current/10",
  danger: "bg-danger text-on-brand hover:opacity-90",
  sky: "bg-sky font-bold text-on-sky hover:opacity-90",
  header:
    "bg-sky font-bold text-on-sky hover:opacity-90 lg:bg-brand lg:text-on-brand",
};

const SIZES = {
  sm: "h-8",
  md: "h-10",
  lg: "h-12",
  header: `
    relative h-8
    before:absolute before:inset-x-0 before:-inset-y-2
    lg:h-10
    lg:before:hidden
  `,
};

type Options = {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

export const buttonClass = ({
  variant = "primary",
  size = "md",
}: Options = {}) =>
  clsx(
    `
      inline-flex shrink-0 press items-center justify-center gap-2 rounded-full
      text-label
      disabled:cursor-not-allowed disabled:opacity-50
    `,
    VARIANTS[variant],
    SIZES[size],
    variant !== "ghost" && (size === "lg" ? "px-6" : "px-4"),
  );

type Props = Omit<ComponentProps<"button">, "className"> &
  Options & { loading?: boolean };

export function Button({
  variant,
  size,
  loading,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      className={buttonClass({ variant, size })}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
