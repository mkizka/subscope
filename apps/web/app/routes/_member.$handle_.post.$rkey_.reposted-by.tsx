import { ReactorsPage } from "@/app/pages/client/reactors-page";

import type { Route } from "./+types/_member.$handle_.post.$rkey_.reposted-by";

export function meta() {
  return [{ title: "リポスト - Subscope" }];
}

export default function RepostedBy({ params }: Route.ComponentProps) {
  return (
    <ReactorsPage
      handle={params.handle}
      rkey={params.rkey}
      kind="reposted-by"
    />
  );
}
