import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { ITimelineFetcher } from "@/app/server/application/interfaces/timeline-fetcher";

type Timeline = {
  posts: TimelinePostDto[];
  cursor?: string;
};

export interface IGetTimelineUseCase {
  execute: (did: string, cursor?: string) => Promise<Timeline>;
}

export interface IGetLocalTimelineUseCase {
  execute: (did: string | null, cursor?: string) => Promise<Timeline>;
}

export const getLocalTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}): IGetLocalTimelineUseCase => ({
  execute: (did, cursor) => timelineFetcher.findLocalPosts(did, cursor),
});

export const getTimelineUseCaseFactory = ({
  timelineFetcher,
}: {
  timelineFetcher: ITimelineFetcher;
}): IGetTimelineUseCase => ({
  execute: (did, cursor) => timelineFetcher.findPosts(did, cursor),
});
