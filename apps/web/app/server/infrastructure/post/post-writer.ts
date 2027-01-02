import { AppBskyRichtextFacet, RichText } from "@atproto/api";
import { TID } from "@atproto/common-web";
import { isUriString, XrpcResponseError } from "@atproto/lex";
import { asAtUriString, AtUri, currentDatetimeString } from "@atproto/syntax";
import profileRecord from "@repo/client/app/bsky/actor/profile";
import postRecord from "@repo/client/app/bsky/feed/post";
import threadgate from "@repo/client/app/bsky/feed/threadgate";
import * as facet from "@repo/client/app/bsky/richtext/facet";
import { asHandle } from "@repo/common/domain";
import type { IHandleResolver } from "@repo/common/interface";
import { imageSize } from "image-size";

import type { ReplyRule } from "@/app/features/post/post-form";
import { toShortUrl } from "@/app/lib/short-url";
import type { PostRef } from "@/app/server/application/dto/new-post";
import type { ILinkCardFetcher } from "@/app/server/application/interfaces/link-card-fetcher";
import type { IOAuthClient } from "@/app/server/application/interfaces/oauth-client";
import type { IPostWriter } from "@/app/server/application/interfaces/post-writer";

const THREADGATE_RULES = {
  follower: { $type: "app.bsky.feed.threadgate#followerRule" },
  following: { $type: "app.bsky.feed.threadgate#followingRule" },
  mention: { $type: "app.bsky.feed.threadgate#mentionRule" },
} as const satisfies Record<ReplyRule, unknown>;

const toStrongRef = ({ uri, cid }: PostRef) => ({
  uri: asAtUriString(uri),
  cid,
});

const shortenLinks = (richText: RichText) => {
  for (const { index, features } of richText.facets ?? []) {
    if (!AppBskyRichtextFacet.isLink(features[0])) continue;
    const { byteStart, byteEnd } = index;
    const shortUrl = toShortUrl(richText.unicodeText.slice(byteStart, byteEnd));
    richText.insert(byteStart, shortUrl);
    index.byteStart = byteStart;
    index.byteEnd = byteStart + shortUrl.length;
    richText.delete(index.byteEnd, byteEnd + shortUrl.length);
  }
};

const getAspectRatio = (bytes: Uint8Array) => {
  const { width, height } = imageSize(bytes);
  return { width, height };
};

export const postWriterFactory = ({
  oauthClient,
  handleResolver,
  linkCardFetcher,
}: {
  oauthClient: IOAuthClient;
  handleResolver: IHandleResolver;
  linkCardFetcher: ILinkCardFetcher;
}): IPostWriter => {
  const restore = async (did: string) => {
    const agent = await oauthClient.restore(did);
    if (!agent) throw new Error("OAuth session not found");
    return agent;
  };
  return {
    async create(did, { text, images, reply, quote, linkCard, langs, allow }) {
      const agent = await restore(did);
      const rkey = TID.nextStr();
      const createdAt = currentDatetimeString();
      const uploaded = await Promise.all(
        images.map(async ({ file, alt }) => {
          const { body } = await agent.uploadBlob(file);
          const aspectRatio = getAspectRatio(
            new Uint8Array(await file.arrayBuffer()),
          );
          return { image: body.blob, alt, aspectRatio };
        }),
      );
      const media =
        uploaded.length > 0
          ? { $type: "app.bsky.embed.images" as const, images: uploaded }
          : undefined;
      const record = quote && { record: toStrongRef(quote) };
      const uri = AtUri.make(did, "app.bsky.feed.post", rkey).toString();
      const richText = new RichText({ text });
      richText.detectFacetsWithoutResolution();
      shortenLinks(richText);
      const resolved = await Promise.all(
        (richText.facets ?? []).map(async (f) => {
          const [feature] = f.features;
          if (!AppBskyRichtextFacet.isMention(feature)) return f;
          const mentioned = await handleResolver.resolve(asHandle(feature.did));
          return mentioned
            ? { ...f, features: [{ ...feature, did: mentioned }] }
            : undefined;
        }),
      );
      const facets = resolved.filter((f) => facet.$matches(f));
      const card =
        linkCard && !record && !media
          ? await linkCardFetcher.find(linkCard)
          : undefined;
      const external =
        linkCard && isUriString(linkCard) && card
          ? {
              $type: "app.bsky.embed.external" as const,
              external: {
                uri: linkCard,
                title: card.title,
                description: card.description,
                thumb:
                  card.thumb && (await agent.uploadBlob(card.thumb)).body.blob,
              },
            }
          : undefined;
      await agent.applyWrites((op) => [
        op.create(
          postRecord,
          {
            text: richText.text,
            facets: facets.length > 0 ? facets : undefined,
            langs,
            embed:
              record && media
                ? { $type: "app.bsky.embed.recordWithMedia", record, media }
                : record
                  ? { $type: "app.bsky.embed.record", ...record }
                  : (media ?? external),
            reply: reply && {
              root: toStrongRef(reply.root),
              parent: toStrongRef(reply.parent),
            },
            createdAt,
          },
          { rkey },
        ),
        ...(allow
          ? [
              op.create(
                threadgate,
                {
                  post: uri,
                  allow: allow.map((rule) => THREADGATE_RULES[rule]),
                  createdAt,
                },
                { rkey },
              ),
            ]
          : []),
      ]);
      return uri;
    },
    async pin(did, post) {
      const agent = await restore(did);
      const current = await agent.get(profileRecord).catch((e: unknown) => {
        if (e instanceof XrpcResponseError && e.error === "RecordNotFound") {
          return undefined;
        }
        throw e;
      });
      await agent.put(profileRecord, {
        ...current?.value,
        pinnedPost: post && toStrongRef(post),
      });
    },
    async delete(did, uri) {
      const agent = await restore(did);
      await agent.delete(postRecord, { rkey: new AtUri(uri).rkey });
    },
  };
};
