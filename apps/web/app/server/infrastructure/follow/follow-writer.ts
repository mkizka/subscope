import { AtUri, currentDatetimeString } from "@atproto/syntax";
import follow from "@repo/client/app/bsky/graph/follow";

import type { IFollowWriter } from "@/app/server/application/interfaces/follow-writer";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";

export const followWriterFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IFollowWriter => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("Failed to restore OAuth session");
    return agent;
  };
  return {
    async create(did, subject) {
      const agent = await restore(did);
      const { uri } = await agent.create(follow, {
        subject,
        createdAt: currentDatetimeString(),
      });
      return uri;
    },
    async delete(did, uri) {
      const agent = await restore(did);
      await agent.delete(follow, { rkey: new AtUri(uri).rkey });
    },
  };
};
