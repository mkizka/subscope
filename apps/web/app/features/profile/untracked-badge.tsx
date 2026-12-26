import { InfoIcon } from "lucide-react";
import { useId } from "react";

import { AboutDialog } from "@/app/features/server/about-dialog";

export function UntrackedBadge() {
  const id = useId();
  const anchor = `--${id.replace(/[^\w-]/g, "")}`;
  return (
    <AboutDialog>
      {(open) => (
        <>
          <button
            type="button"
            popoverTarget={id}
            style={{ anchorName: anchor }}
            className="
              inline-flex shrink-0 items-center gap-1 rounded-full bg-groove
              px-2 text-caption text-muted
            "
          >
            一部のみ表示
            <InfoIcon className="size-3" aria-hidden />
          </button>
          <div
            id={id}
            popover="auto"
            className="
              m-0 w-64 pop-in space-y-1 rounded-xl border border-line bg-surface
              p-3 text-label text-ink shadow-lg
            "
            style={{
              positionAnchor: anchor,
              positionArea: "bottom span-right",
              positionTryFallbacks: "flip-inline",
              transformOrigin: "top left",
            }}
          >
            <p className="font-bold">一部のみ表示</p>
            <p>メンバーではないため一部のデータのみ表示されています。</p>
            <button
              type="button"
              className="
                text-brand
                hover:underline
              "
              onClick={open}
            >
              詳しく
            </button>
          </div>
        </>
      )}
    </AboutDialog>
  );
}
