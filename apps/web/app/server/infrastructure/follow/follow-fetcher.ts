import { Client } from "@atproto/lex";
import getServerMemberFollowers from "@repo/client/me/subsco/graph/getServerMemberFollowers";

import type { IFollowFetcher } from "@/app/server/application/interfaces/follow-fetcher";
import type { Env } from "@/app/server/env";
import { toAccount } from "@/app/server/infrastructure/account/account-fetcher";

export const followFetcherFactory = ({
  env,
}: {
  env: Pick<Env, "APPVIEW_URL">;
}): IFollowFetcher => {
  const publicClient = new Client(env.APPVIEW_URL);
  return {
    async findMemberFollowers({ account, cursor }) {
      const res = await publicClient.call(getServerMemberFollowers, {
        actor: account,
        limit: 50,
        cursor,
      });
      return { accounts: res.followers.map(toAccount), cursor: res.cursor };
    },
  };
};
