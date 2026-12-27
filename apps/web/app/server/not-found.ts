import { XrpcResponseError } from "@atproto/lex";
import { data } from "react-router";

const notFoundMessages = new Set(["Profile not found", "List not found"]);

export const rethrowAsNotFound = (e: unknown): never => {
  if (
    e instanceof XrpcResponseError &&
    (e.error === "NotFound" || notFoundMessages.has(e.message))
  ) {
    throw data("ページが見つかりません", { status: 404 });
  }
  throw e;
};
