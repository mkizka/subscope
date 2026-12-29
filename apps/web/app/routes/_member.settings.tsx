import { redirectDocument } from "react-router";

import { didContext } from "@/app/context/did";
import { SettingsPage } from "@/app/pages/client/settings-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/_member.settings";

export const action = async ({ request, context }: Route.ActionArgs) => {
  await di.leaveMemberUseCase.execute(context.get(didContext));
  return redirectDocument("/login", {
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

export default function Settings() {
  return <SettingsPage />;
}
