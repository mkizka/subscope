import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";
import type { ITimelineQuery } from "@/app/server/application/interfaces/timeline-query";

type Timeline = {
  posts: TimelinePostDto[];
  cursor?: string;
};

export interface IGetTimelineUseCase {
  execute: (did: string, cursor?: string) => Promise<Timeline | null>;
}

export interface IGetLocalTimelineUseCase {
  execute: (did: string | null, cursor?: string) => Promise<Timeline | null>;
}

export const getLocalTimelineUseCaseFactory = ({
  timelineQuery,
}: {
  timelineQuery: ITimelineQuery;
}): IGetLocalTimelineUseCase => ({
  async execute(did, cursor) {
    const isMember = did ? await timelineQuery.isMember(did) : true;
    if (!isMember) return null;
    return timelineQuery.findLocalPosts(did, cursor);
  },
});

export const getTimelineUseCaseFactory = ({
  timelineQuery,
}: {
  timelineQuery: ITimelineQuery;
}): IGetTimelineUseCase => ({
  async execute(did, cursor) {
    const isMember = await timelineQuery.isMember(did);
    if (!isMember) return null;
    return timelineQuery.findPosts(did, cursor);
  },
});
