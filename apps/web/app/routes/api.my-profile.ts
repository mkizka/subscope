import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { profileSchema } from "@/app/features/profile/profile-edit-dialog";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.my-profile";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => {
  throw new Response(null, { status: 405 });
};

export const action = async ({ request, context }: Route.ActionArgs) => {
  const submission = parseWithZod(await request.formData(), {
    schema: profileSchema,
  });
  if (submission.status !== "success") {
    throw data("プロフィールの内容が不正です", { status: 400 });
  }
  await di.profileWriter.update(context.get(didContext), submission.value);
  return data({ saved: true });
};
