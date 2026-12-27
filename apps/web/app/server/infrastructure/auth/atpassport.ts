import { AtPassport } from "@atpassport/client";
import { createCookie } from "react-router";
import { z } from "zodV4";

import type { IAtPassport } from "@/app/server/application/interfaces/atpassport";
import type { Env } from "@/app/server/env";

const cookieSchema = z.object({
  atpstate: z.string(),
  readonly: z.boolean(),
  register: z.boolean(),
});

export const atPassportFactory = ({
  env,
}: {
  env: Pick<Env, "COOKIE_SECRET" | "NODE_ENV" | "PUBLIC_URL">;
}): IAtPassport => {
  const client = new AtPassport({
    callbackUrl: new URL("/login/atpassport/callback", env.PUBLIC_URL).href,
    lang: "ja",
  });
  const cookie = createCookie("subscope_atpstate", {
    secrets: [env.COOKIE_SECRET],
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    maxAge: 5 * 60,
    sameSite: "lax",
  });
  return {
    async start(options) {
      const { url, atpstate } = client.generateAuthUrl();
      return {
        url,
        setCookie: await cookie.serialize({ atpstate, ...options }),
      };
    },
    async finish(url, cookieHeader) {
      const parsed = cookieSchema.safeParse(await cookie.parse(cookieHeader));
      if (!parsed.success) return null;
      const { atpstate, ...options } = parsed.data;
      try {
        const { handle } = client.parseCallback(url, atpstate);
        return handle ? { handle, ...options } : null;
      } catch {
        return null;
      }
    },
  };
};
