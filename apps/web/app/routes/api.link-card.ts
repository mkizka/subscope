import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { linkCardUrlSchema } from "@/app/features/post/post-form-container";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.link-card";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const url = linkCardUrlSchema.safeParse(
    new URL(request.url).searchParams.get("url"),
  );
  if (!url.success) {
    throw data("URLが不正です", { status: 400 });
  }
  const result = await di.getLinkCardUseCase.execute(
    context.get(didContext),
    url.data,
  );
  if ("rateLimited" in result) {
    throw data("リンクカードの取得が多すぎます", { status: 429 });
  }
  return data(result.card ?? null);
};
