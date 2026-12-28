import { ServerPage } from "@/app/pages/client/server-page";

export function meta() {
  return [{ title: "サーバーについて - Subscope" }];
}

export default function Server() {
  return <ServerPage />;
}
