import { clsx } from "clsx";
import { BellIcon, InfoIcon, LoaderCircle } from "lucide-react";
import { useId } from "react";

import type { PushSettingState } from "@/app/lib/push-setting";

type Props = {
  state: Exclude<PushSettingState, "unavailable">;
  isPending: boolean;
  onToggle: () => void;
};

const blocked = {
  denied: {
    label: "ブロック中",
    help: "ブラウザのサイト設定で、このサイトの通知を許可すると使えます。",
  },
  unsupported: {
    label: "非対応",
    help: "iPhone・iPadでは、このサイトをホーム画面に追加して開くと使えます。",
  },
};

function BlockedNote({ state }: { state: keyof typeof blocked }) {
  const id = useId();
  const anchor = `--${id.replace(/[^\w-]/g, "")}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        style={{ anchorName: anchor }}
        className="
          inline-flex h-10 shrink-0 items-center gap-1 rounded-full px-3
          text-label text-muted
          hover:bg-surface-2
        "
      >
        <InfoIcon className="size-4" aria-hidden />
        {blocked[state].label}
      </button>
      <div
        id={id}
        popover="auto"
        className="
          m-0 w-64 pop-in rounded-xl border border-line bg-surface p-3
          text-label text-ink shadow-lg
        "
        style={{
          positionAnchor: anchor,
          positionArea: "bottom span-left",
          positionTryFallbacks: "flip-inline",
          transformOrigin: "top right",
        }}
      >
        {blocked[state].help}
      </div>
    </>
  );
}

export function PushSetting({ state, isPending, onToggle }: Props) {
  const isOn = state === "on";
  return (
    <section
      className="
        space-y-4 p-4
        lg:px-6
      "
    >
      <h2 className="text-label font-bold">通知</h2>
      {state === "denied" || state === "unsupported" ? (
        <div className="flex items-center gap-3 rounded-xl px-3 py-2">
          <BellIcon className="size-6 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1 text-body">プッシュ通知</div>
          <BlockedNote state={state} />
        </div>
      ) : (
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          disabled={isPending}
          onClick={onToggle}
          className="
            flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left
            hover:bg-surface-2
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          <BellIcon className="size-6 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1 text-body">プッシュ通知</div>
          {isPending && <LoaderCircle className="size-4 animate-spin" />}
          <span
            aria-hidden
            className={clsx(
              `
                relative h-6 w-11 shrink-0 rounded-full
                after:absolute after:top-0.75 after:size-4.5 after:rounded-full
                after:bg-surface
              `,
              isOn
                ? `
                  bg-brand
                  after:left-5.75
                `
                : `
                  bg-line
                  after:left-0.75
                `,
            )}
          />
        </button>
      )}
    </section>
  );
}
