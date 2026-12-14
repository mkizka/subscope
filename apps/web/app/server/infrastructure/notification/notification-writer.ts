import updateSeen from "@repo/client/app/bsky/notification/updateSeen";

import type { INotificationWriter } from "@/app/server/application/interfaces/notification-writer";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";

export const notificationWriterFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): INotificationWriter => ({
  async updateSeen(did, seenAt) {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("Failed to restore OAuth session");
    await agent.call(updateSeen, { seenAt });
  },
});
