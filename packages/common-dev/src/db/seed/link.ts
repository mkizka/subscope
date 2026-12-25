import type { ActorContext } from "./context.js";
import { saveRecord } from "./record.js";

export const link = (ctx: ActorContext, url: string) =>
  saveRecord(ctx, { $type: "app.bsky.actor.link", url });
