import { createHash, timingSafeEqual } from "node:crypto";

import verifyAccess from "@repo/client/me/subsco/admin/verifyAccess";
import { data, redirect, type RouterContextProvider } from "react-router";

import { didContext } from "@/app/context/did";
import { di } from "@/app/server/di";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

const isAdminApiTokenRequest = (request: Request) => {
  const authorization = request.headers.get("Authorization");
  return (
    di.env.ADMIN_API_TOKEN !== undefined &&
    authorization !== null &&
    request.method === "GET" &&
    new URL(request.url).pathname.startsWith("/admin/bull-board/api/") &&
    timingSafeEqual(
      sha256(authorization),
      sha256(`Bearer ${di.env.ADMIN_API_TOKEN}`),
    )
  );
};

export const getAgent = async (request: Request) => {
  const did = await di.cookieSessionStorage.getDid(
    request.headers.get("Cookie"),
  );
  return did ? di.oauthClient.restore(did) : null;
};

const deniedResponse = (request: Request, redirectTo: string) =>
  /^\/(admin\/)?api\//.test(new URL(request.url).pathname)
    ? new Response(null, { status: 401 })
    : redirect(redirectTo);

export const memberRequiredMiddleware = async ({
  request,
  context,
}: {
  request: Request;
  context: Readonly<RouterContextProvider>;
}) => {
  const agent = await getAgent(request);
  if (!agent) {
    throw deniedResponse(request, "/login");
  }
  const isMember = await di.checkMemberUseCase.execute(agent.assertDid);
  if (!isMember) {
    throw deniedResponse(request, "/register");
  }
  context.set(didContext, agent.assertDid);
};

export const adminRequiredMiddleware = async ({
  request,
  context,
}: {
  request: Request;
  context: Readonly<RouterContextProvider>;
}) => {
  if (isAdminApiTokenRequest(request)) {
    return;
  }
  const agent = await getAgent(request);
  if (!agent) {
    throw deniedResponse(request, "/login");
  }
  const response = await agent.call(verifyAccess);
  if (response.status !== "authorized") {
    throw data("ログイン中のアカウントが管理者ではありません", { status: 403 });
  }
  context.set(didContext, agent.assertDid);
};
