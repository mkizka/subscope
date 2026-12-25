import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";

export const getLocalTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}) => ({
  execute: (did: string | null, cursor?: string) =>
    timelineFetcher.findLocalPosts(did, cursor),
});

export const getTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}) => ({
  execute: (did: string, cursor?: string) =>
    timelineFetcher.findPosts(did, cursor),
});
