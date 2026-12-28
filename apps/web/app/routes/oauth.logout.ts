import { redirectDocument } from "react-router";

import { di } from "@/app/server/di";

import type { Route } from "./+types/oauth.logout";

export const loader = () => {
  throw new Response(null, { status: 405 });
};

export const action = async ({ request }: Route.ActionArgs) => {
  return redirectDocument("/login", {
    headers: {
      "Set-Cookie": await di.cookieSessionStorage.destroy(
        request.headers.get("Cookie"),
      ),
    },
  });
};
