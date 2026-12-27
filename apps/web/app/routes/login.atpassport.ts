import { redirect } from "react-router";

import { di } from "@/app/server/di";

import type { Route } from "./+types/login.atpassport";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url);
  const { url, setCookie } = await di.atPassport.start({
    readonly: searchParams.get("readonly") === "on",
    register: searchParams.get("register") === "on",
  });
  return redirect(url, { headers: { "Set-Cookie": setCookie } });
};
