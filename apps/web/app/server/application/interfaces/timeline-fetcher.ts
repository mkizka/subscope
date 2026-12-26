import type { TimelinePostDto } from "@/app/server/application/dto/timeline-post-dto";

export interface ITimelineFetcher {
  findPosts: (
    did: string,
    cursor?: string,
  ) => Promise<{ posts: TimelinePostDto[]; cursor?: string }>;
  findLocalPosts: (
    did: string | null,
    cursor?: string,
  ) => Promise<{ posts: TimelinePostDto[]; cursor?: string }>;
  searchPosts: (
    did: string,
    params: { q: string; cursor?: string },
  ) => Promise<{ posts: TimelinePostDto[]; cursor?: string }>;
}
