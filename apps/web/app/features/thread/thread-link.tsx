import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";

import { useMe } from "@/app/features/navigation/side-nav-container";
import type { TimelinePost } from "@/app/features/timeline/timeline-feed";
import { leaveForThread } from "@/app/lib/use-post-transition";

import { prepareThread, threadPath } from "./thread-query";

export function ThreadLink({ post }: { post: TimelinePost }) {
  const queryClient = useQueryClient();
  const me = useMe();
  return (
    <Link
      to={threadPath(post)}
      aria-label="スレッドを開く"
      className="absolute inset-0"
      onClick={(e) => {
        if (!me) return;
        prepareThread(queryClient, post);
        const row = e.currentTarget.closest("article");
        if (row) leaveForThread(row);
      }}
    />
  );
}
