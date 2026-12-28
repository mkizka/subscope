import { MyListsPage } from "@/app/pages/client/my-lists-page";

export function meta() {
  return [{ title: "リスト - Subscope" }];
}

export default function Lists() {
  return <MyListsPage />;
}
