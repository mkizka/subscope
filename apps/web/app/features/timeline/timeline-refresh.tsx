import { ArrowUp, LoaderCircle } from "lucide-react";

import { Button } from "@/app/components/ui/button";

type Props = {
  refreshing: boolean;
  hasNewPosts: boolean;
  onShowNewPosts: () => void;
};

export function TimelineRefresh({
  refreshing,
  hasNewPosts,
  onShowNewPosts,
}: Props) {
  if (!refreshing && !hasNewPosts) return null;
  return (
    <div className="sticky top-(--header-bottom) z-raised h-0 transition-[top]">
      <div
        className="
          pointer-events-none absolute inset-x-0 top-2 flex justify-center
        "
      >
        {refreshing ? (
          <div
            role="status"
            aria-label="タイムラインを更新中"
            className="
              flex h-10 items-center gap-2 rounded-full border border-line
              bg-surface px-4 text-label shadow-lg
            "
          >
            <LoaderCircle className="size-4 animate-spin" />
            更新中
          </div>
        ) : (
          <div className="pointer-events-auto rounded-full shadow-lg">
            <Button onClick={onShowNewPosts}>
              <ArrowUp className="size-4" />
              新しい投稿
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
