import { Client } from "@atproto/lex";
import getServerMemberFollowers from "@repo/client/me/subsco/graph/getServerMemberFollowers";

import type { IFollowFetcher } from "@/app/server/application/interfaces/follow-fetcher";
import type { Env } from "@/app/server/env";

export const followFetcherFactory = ({
  env,
}: {
  env: Pick<Env, "APPVIEW_URL">;
}): IFollowFetcher => {
  const publicClient = new Client(env.APPVIEW_URL);
  return {
    async findMemberFollowers(subject) {
      const { followers } = await publicClient.call(getServerMemberFollowers, {
        actor: subject,
        limit: 100,
      });
      return followers.map((follower) => follower.did);
    },
  };
};
