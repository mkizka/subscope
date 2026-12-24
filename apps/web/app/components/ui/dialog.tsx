import { clsx } from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"dialog">, "className" | "onClick"> & {
  title: string;
  actions: ReactNode;
  alignTop?: boolean;
};

export function Dialog({
  title,
  actions,
  alignTop,
  children,
  ...props
}: Props) {
  return (
    <dialog
      className={clsx(
        `
          mx-auto w-lg max-w-[calc(100%-2rem)] pop-in rounded-3xl bg-surface
          text-left text-ink
          backdrop:bg-black/40
        `,
        alignTop
          ? `
            mt-4 mb-auto
            md:my-auto
          `
          : "my-auto",
      )}
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      {...props}
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 className="text-heading">{title}</h2>
        {children}
        <div className="flex justify-end gap-2">{actions}</div>
      </div>
    </dialog>
  );
}
