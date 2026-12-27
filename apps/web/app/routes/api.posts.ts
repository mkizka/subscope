import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { didContext } from "@/app/context/did";
import { postSchema } from "@/app/features/post/post-form-container";
import { deletePostSchema } from "@/app/features/post/post-toolbar-container";
import { memberRequiredMiddleware } from "@/app/middlewares/auth";
import { di } from "@/app/server/di";

import type { Route } from "./+types/api.posts";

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
    const submission = parseWithZod(formData, { schema: deletePostSchema });
    if (submission.status !== "success") {
      throw data("投稿の指定が不正です", { status: 400 });
    }
    await di.deletePostUseCase.execute(did, submission.value.uri);
    return null;
  }
  const submission = parseWithZod(formData, { schema: postSchema });
  if (submission.status !== "success") {
    throw data("投稿内容が不正です", { status: 400 });
  }
  const { text, image, alt, type, uri, cid, rootUri, rootCid, linkCard } =
    submission.value;
  const subject = uri && cid ? { uri, cid } : undefined;
  const root = rootUri && rootCid ? { uri: rootUri, cid: rootCid } : subject;
  const lang = request.headers
    .get("accept-language")
    ?.match(/^[a-z]{2,3}\b/i)?.[0]
    .toLowerCase();
  await di.createPostUseCase.execute(did, {
    text,
    images: image.map((file, i) => ({ file, alt: alt[i] ?? "" })),
    reply:
      type === "reply" && subject && root
        ? { root, parent: subject }
        : undefined,
    quote: type === "quote" ? subject : undefined,
    linkCard,
    langs: lang ? [lang] : undefined,
    allow: submission.value.threadgate ? submission.value.allow : undefined,
  });
  return null;
};
