import { ReactorsPage } from "@/app/pages/client/reactors-page";

import type { Route } from "./+types/_member.$handle_.post.$rkey_.liked-by";

export function meta() {
  return [{ title: "いいね - Subscope" }];
}

export default function LikedBy({ params }: Route.ComponentProps) {
  return (
    <ReactorsPage handle={params.handle} rkey={params.rkey} kind="liked-by" />
  );
}
