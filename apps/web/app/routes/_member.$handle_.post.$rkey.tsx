import { ThreadPage } from "@/app/pages/client/thread-page";

import type { Route } from "./+types/_member.$handle_.post.$rkey";

export function meta() {
  return [{ title: "スレッド - Subscope" }];
}

export default function Thread({ params }: Route.ComponentProps) {
  return <ThreadPage handle={params.handle} rkey={params.rkey} />;
}
