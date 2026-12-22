import { redirect } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { SettingsPage } from "@/app/pages/client/settings-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/settings";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ context }: Route.LoaderArgs) => {
  return {
    accountUrl: await di.oauthClient.getAccountUrl(context.get(didContext)),
    serverHost: decodeURIComponent(di.env.APPVIEW_DID.replace(/^did:web:/, "")),
  };
};

export const action = async ({ request, context }: Route.ActionArgs) => {
  await di.leaveMemberUseCase(context.get(didContext));
  return redirect("/login", {
    headers: {
      "Set-Cookie": await di.cookieSessionStorage.destroy(
        request.headers.get("Cookie"),
      ),
    },
  });
};

export function meta() {
  return [{ title: "設定 - Subscope" }];
}

export default function Settings({ loaderData }: Route.ComponentProps) {
  return (
    <SettingsPage
      accountUrl={loaderData.accountUrl}
      serverHost={loaderData.serverHost}
    />
  );
}
