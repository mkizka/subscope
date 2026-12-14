import type { ILinkCardFetcher } from "@/app/server/application/interfaces/link-card-fetcher";
import type { ILinkCardRateLimiter } from "@/app/server/application/interfaces/link-card-rate-limiter";

export type LinkCardDto = {
  uri: string;
  title: string;
  description: string;
  thumb?: string;
};

export interface IGetLinkCardUseCase {
  execute: (
    did: string,
    url: string,
  ) => Promise<{ rateLimited: true } | { card?: LinkCardDto }>;
}

export const getLinkCardUseCaseFactory = ({
  linkCardFetcher,
  linkCardRateLimiter,
}: {
  linkCardFetcher: ILinkCardFetcher;
  linkCardRateLimiter: ILinkCardRateLimiter;
}): IGetLinkCardUseCase => ({
  async execute(did, url) {
    const allowed = await linkCardRateLimiter.consume(did);
    if (!allowed) {
      return { rateLimited: true };
    }
    const card = await linkCardFetcher.find(url);
    if (!card) return {};
    const { thumb, ...rest } = card;
    return {
      card: {
        uri: url,
        ...rest,
        thumb:
          thumb &&
          `data:${thumb.type};base64,${Buffer.from(await thumb.arrayBuffer()).toString("base64")}`,
      },
    };
  },
});
