import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect } from "react-router";

import { didContext } from "@/app/context/did";
import { grantSchema } from "@/app/features/settings/write-permission-container";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/oauth.grant";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => {
  throw new Response(null, { status: 405 });
};

export const action = async ({ request, context }: Route.ActionArgs) => {
  const submission = parseWithZod(await request.formData(), {
    schema: grantSchema,
  });
  if (submission.status !== "success") {
    throw data("戻り先の指定が不正です", { status: 400 });
  }
  return redirect(
    await di.oauthClient.authorize(context.get(didContext), {
      returnTo: submission.value.returnTo,
    }),
  );
};
