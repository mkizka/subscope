import { type Did } from "@atproto/did";
import type * as AppBskyActorSearchActors from "@repo/client/app/bsky/actor/searchActors";

import type { IProfileQuery } from "../../interfaces/queries/profile-query.js";
import type { ProfileViews } from "../../views/profile-views.js";
import type { ViewContextFactory } from "../../views/view-context.js";

type SearchActorsParams = {
  query: string | undefined;
  limit: number;
  cursor?: string;
  viewerDid?: Did | null;
};

export class SearchActorsUseCase {
  constructor(
    private readonly deps: {
      profileQuery: IProfileQuery;
      viewContextFactory: ViewContextFactory;
      profileViews: ProfileViews;
    },
  ) {}

  async execute(
    params: SearchActorsParams,
  ): Promise<AppBskyActorSearchActors.$OutputBody> {
    if (!params.query || params.query.trim() === "") {
      return {
        cursor: undefined,
        actors: [],
      };
    }

    const offset = Math.max(0, Math.trunc(Number(params.cursor) || 0));
    const profiles = await this.deps.profileQuery.search({
      query: params.query,
      limit: params.limit + 1,
      offset,
    });
    const items = profiles.slice(0, params.limit);
    const cursor =
      profiles.length > params.limit
        ? String(offset + params.limit)
        : undefined;

    const ctx = this.deps.viewContextFactory.create({
      viewerDid: params.viewerDid,
    });
    const accounts = await Promise.all(
      items.map((profile) =>
        this.deps.profileViews.view(profile.accountDid, ctx),
      ),
    );

    return {
      cursor,
      actors: accounts.filter((account) => account !== undefined),
    };
  }
}
