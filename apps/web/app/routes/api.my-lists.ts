import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { deleteListSchema } from "@/app/features/list/list-detail-container";
import { listSchema } from "@/app/features/list/list-form-container";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.my-lists";

export const middleware: Route.MiddlewareFunction[] = [
  memberRequiredMiddleware,
];

export const loader = () => {
  throw new Response(null, { status: 405 });
};

export const action = async ({ request, context }: Route.ActionArgs) => {
  const formData = await request.formData();
  const did = context.get(didContext);
  if (request.method === "DELETE") {
    const submission = parseWithZod(formData, { schema: deleteListSchema });
    if (submission.status !== "success") {
      throw data("リストの指定が不正です", { status: 400 });
    }
    await di.deleteListUseCase.execute(did, submission.value.rkey);
    return null;
  }
  const submission = parseWithZod(formData, { schema: listSchema });
  if (submission.status !== "success") {
    throw data("リストの内容が不正です", { status: 400 });
  }
  const { rkey, ...input } = submission.value;
  if (rkey) {
    await di.updateListUseCase.execute(did, { rkey, input });
  } else {
    await di.createListUseCase.execute(did, input);
  }
  return null;
};
