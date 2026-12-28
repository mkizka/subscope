import { SearchPage } from "@/app/pages/client/search-page";

export function meta() {
  return [{ title: "検索 - Subscope" }];
}

export default function Search() {
  return <SearchPage />;
}
