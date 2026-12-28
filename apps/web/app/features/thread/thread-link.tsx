import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";

import type { TimelinePost } from "@/app/features/timeline/timeline-feed";
import { leaveForThread } from "@/app/lib/use-post-transition";

import { prepareThread, threadPath } from "./thread-query";

export function ThreadLink({ post }: { post: TimelinePost }) {
  const queryClient = useQueryClient();
  return (
    <Link
      to={threadPath(post)}
      aria-label="スレッドを開く"
      className="absolute inset-0"
      onClick={(e) => {
        prepareThread(queryClient, post);
        const row = e.currentTarget.closest("article");
        if (row) leaveForThread(row);
      }}
    />
  );
}
