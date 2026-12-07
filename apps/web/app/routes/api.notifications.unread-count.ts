import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.notifications.unread-count";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ context }: Route.LoaderArgs) => {
  return data(
    await di.countUnreadNotificationsUseCase.execute(context.get(didContext)),
  );
};
