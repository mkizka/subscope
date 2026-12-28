import { ListPage } from "@/app/pages/client/list-page";

import type { Route } from "./+types/_member.$handle_.lists_.$rkey";

export function meta() {
  return [{ title: "リスト - Subscope" }];
}

export default function List({ params }: Route.ComponentProps) {
  return <ListPage handle={params.handle} rkey={params.rkey} />;
}
