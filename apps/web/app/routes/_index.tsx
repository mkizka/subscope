import { parseWithZod } from "@conform-to/zod/v4";
import { data, redirect } from "react-router";

import { didContext } from "@/app/context/did";
import { postSchema } from "@/app/features/post/post-form-container";
import { getAgent, memberRequiredMiddleware } from "@/app/middlewares/auth";
import { TimelinePage } from "@/app/pages/client/timeline-page";
import { di } from "@/app/server/di";

import type { Route } from "./+types/_index";

export function meta() {
  return [
    { title: "Subscope - 省ストレージなBluesky互換AppView" },
    {
      name: "description",
      content: "Tapを利用して省ストレージを目指したBluesky互換のAppView",
    },
  ];
}

export const middleware: Route.MiddlewareFunction[] = [
  async (args) => {
    const guest =
      args.request.method === "GET" && !(await getAgent(args.request));
    if (!guest) {
      await memberRequiredMiddleware(args);
      return;
    }
    const step = await di.getLoginStepUseCase.execute(null);
    if (step === "setup") {
      throw redirect("/login");
    }
  },
];

export const loader = async ({ request }: Route.LoaderArgs) => ({
  guest: !(await getAgent(request)),
});

export const action = async ({ request, context }: Route.ActionArgs) => {
  const submission = parseWithZod(await request.formData(), {
    schema: postSchema,
  });
  if (submission.status !== "success") {
    return data({ error: "投稿内容が不正です" }, { status: 400 });
  }
  const { text, image, alt, type, uri, cid, rootUri, rootCid, linkCard } =
    submission.value;
  const subject = uri && cid ? { uri, cid } : undefined;
  const root = rootUri && rootCid ? { uri: rootUri, cid: rootCid } : subject;
  const lang = request.headers
    .get("accept-language")
    ?.match(/^[a-z]{2,3}\b/i)?.[0]
    .toLowerCase();
  try {
    const postUri = await di.createPostUseCase.execute(
      context.get(didContext),
      {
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
      },
    );
    return data({ uri: postUri });
  } catch (e) {
    di.loggerManager.createLogger("_index").error(e, "Failed to create post");
    return data({ error: "投稿に失敗しました" }, { status: 500 });
  }
};

export default function Home({ loaderData }: Route.ComponentProps) {
  return <TimelinePage guest={loaderData.guest} />;
}
