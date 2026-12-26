import { redirect } from "react-router";

import { di } from "@/app/server/di";

import type { Route } from "./+types/login.atpassport";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { url, setCookie } = await di.atPassport.start({
    readonly: new URL(request.url).searchParams.get("readonly") === "on",
  });
  return redirect(url, { headers: { "Set-Cookie": setCookie } });
};
