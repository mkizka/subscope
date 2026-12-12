import type { AtUri } from "@atproto/syntax";
import type { AfterCommitContext, IJobScheduler } from "@repo/common/interface";

export class StatsService {
  constructor(private readonly jobScheduler: IJobScheduler) {}

  recount({ ctx, posts }: { ctx: AfterCommitContext; posts: AtUri[] }) {
    for (const uri of posts) {
      ctx.afterCommit(() => this.jobScheduler.scheduleAggregatePostStats(uri));
    }
  }
}
