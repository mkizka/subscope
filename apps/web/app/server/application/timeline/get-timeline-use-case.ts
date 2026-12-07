import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { ITimelineQuery } from "@/app/server/application/interfaces/timeline-query";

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
  timelineQuery,
}: {
  timelineQuery: ITimelineQuery;
}): IGetLocalTimelineUseCase => ({
  execute: (did, cursor) => timelineQuery.findLocalPosts(did, cursor),
});

export const getTimelineUseCaseFactory = ({
  timelineQuery,
}: {
  timelineQuery: ITimelineQuery;
}): IGetTimelineUseCase => ({
  execute: (did, cursor) => timelineQuery.findPosts(did, cursor),
});
