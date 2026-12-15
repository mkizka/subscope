import { XrpcResponseError } from "@atproto/lex";
import profileRecord from "@repo/client/app/bsky/actor/profile";

import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { IProfileWriter } from "@/app/server/application/interfaces/profile-writer";

export const profileWriterFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): IProfileWriter => ({
  async update(did, { avatar, banner, ...input }) {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("Failed to restore OAuth session");
    const current = await agent.get(profileRecord).catch((e: unknown) => {
      if (e instanceof XrpcResponseError && e.error === "RecordNotFound") {
        return undefined;
      }
      throw e;
    });
    await agent.put(profileRecord, {
      ...current?.value,
      ...input,
      ...(avatar && { avatar: (await agent.uploadBlob(avatar)).body.blob }),
      ...(banner && { banner: (await agent.uploadBlob(banner)).body.blob }),
    });
  },
});
