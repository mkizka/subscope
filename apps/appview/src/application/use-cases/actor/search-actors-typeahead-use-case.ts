import { type Did } from "@atproto/did";
import type * as AppBskyActorSearchActorsTypeahead from "@repo/client/app/bsky/actor/searchActorsTypeahead";

import type { IProfileQuery } from "../../interfaces/queries/profile-query.js";
import type { ProfileViews } from "../../views/profile-views.js";
import type { ViewContextFactory } from "../../views/view-context.js";

type SearchActorsTypeaheadParams = {
  query: string | undefined;
  limit: number;
  viewerDid?: Did | null;
};

export class SearchActorsTypeaheadUseCase {
  constructor(
    private readonly deps: {
      profileQuery: IProfileQuery;
      viewContextFactory: ViewContextFactory;
      profileViews: ProfileViews;
    },
  ) {}

  async execute(
    params: SearchActorsTypeaheadParams,
  ): Promise<AppBskyActorSearchActorsTypeahead.$OutputBody> {
    if (!params.query || params.query.trim() === "") {
      return {
        actors: [],
      };
    }

    const profiles = await this.deps.profileQuery.searchUnordered({
      query: params.query,
      limit: params.limit,
      prefix: params.query.length < 3,
    });

    const ctx = this.deps.viewContextFactory.create({
      viewerDid: params.viewerDid,
    });
    const accounts = await Promise.all(
      profiles.map((profile) =>
        this.deps.profileViews.basic(profile.accountDid, ctx),
      ),
    );

    return {
      actors: accounts.filter((account) => account !== undefined),
    };
  }
}
