import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";

export const getLocalTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}) => ({
  execute: (
    did: string | null,
    { cursor, latest }: { cursor?: string; latest: boolean },
  ) => timelineFetcher.findLocalPosts(did, { cursor, limit: latest ? 1 : 50 }),
});

export const getTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}) => ({
  execute: (
    did: string,
    { cursor, latest }: { cursor?: string; latest: boolean },
  ) => timelineFetcher.findPosts(did, { cursor, limit: latest ? 1 : 50 }),
});
