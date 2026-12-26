import { AtUri } from "@atproto/syntax";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { PenSquareIcon } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";
import {
  Link,
  useBlocker,
  useFetcher,
  useNavigate,
  useSearchParams,
} from "react-router";
import { z } from "zodV4";

import {
  BackButton,
  PageHeader,
  useGoBack,
} from "@/app/components/page-header";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { useMe } from "@/app/features/navigation/side-nav-container";
import type { TimelinePost } from "@/app/features/timeline/timeline-feed";
import { compressImage } from "@/app/lib/compress-image";
import { fetchJson } from "@/app/lib/fetch-json";
import type { loader as threadLoader } from "@/app/routes/api.thread";
import type { action } from "@/app/routes/compose";
import type { AccountDto } from "@/app/server/application/dto/account";
import type { LinkCardDto } from "@/app/server/application/post/get-link-card-use-case";

import { DiscardPostDialog } from "./discard-post-dialog";
import {
  COMPOSE_TITLES,
  countGraphemes,
  MAX_IMAGES,
  MAX_POST_LENGTH,
  PostForm,
  REPLY_RULES,
} from "./post-form";

type ThreadResponse = Awaited<ReturnType<typeof threadLoader>>["data"];

export const linkCardUrlSchema = z.url({ protocol: /^https?$/ }).max(2000);

const findUrl = (text: string) => {
  const url = /https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/
    .exec(text)?.[0]
    .replace(/[.,;:!?'")\]]+$/, "");
  return linkCardUrlSchema.safeParse(url).data;
};

const findMentionQuery = (text: string) =>
  /(?:^|\s)@([\w.-]+)$/.exec(text)?.[1];

export const postSchema = z
  .object({
    text: z
      .string()
      .default("")
      .refine((text) => countGraphemes(text) <= MAX_POST_LENGTH),
    image: z.array(z.instanceof(File)).max(MAX_IMAGES).default([]),
    alt: z.array(z.string().default("")).default([]),
    type: z.enum(["reply", "quote"]).optional(),
    uri: z.string().optional(),
    cid: z.string().optional(),
    rootUri: z.string().optional(),
    rootCid: z.string().optional(),
    threadgate: z.boolean().default(false),
    allow: z.array(z.enum(REPLY_RULES.map(({ rule }) => rule))).default([]),
    linkCard: linkCardUrlSchema.optional(),
  })
  .refine(({ text, image }) => text.trim() !== "" || image.length > 0);

type ComposeType = "reply" | "quote";

const composeTargetKey = (uri: string) => ["compose-target", uri];

const minReplyCountKey = (uri: string) => ["min-reply-count", uri];

export function useMinReplyCount(uri: string) {
  const { data = 0 } = useQuery<number>({
    queryKey: minReplyCountKey(uri),
    queryFn: skipToken,
  });
  return data;
}

export function useCompose() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return ({ type, post }: { type: ComposeType; post: TimelinePost }) => {
    queryClient.setQueryData(composeTargetKey(post.uri), post);
    void navigate(`/compose?${new URLSearchParams({ [type]: post.uri })}`);
  };
}

const fetchTarget = async (uri: string): Promise<TimelinePost> => {
  const { host, rkey } = new AtUri(uri);
  const { post } = await fetchJson<ThreadResponse>(
    `/api/thread?${new URLSearchParams({ handle: host, rkey })}`,
  );
  return post;
};

function PostFormContainer({
  target,
}: {
  target?: { type: ComposeType; post: TimelinePost };
}) {
  const me = useMe();
  const goBack = useGoBack();
  const queryClient = useQueryClient();
  const fetcher = useFetcher<typeof action>();
  const uri =
    fetcher.data && "uri" in fetcher.data ? fetcher.data.uri : undefined;
  const submitter = useMutation({
    mutationFn: async ({
      formData,
      images,
    }: {
      formData: FormData;
      images: File[];
    }) => {
      for (const image of images) {
        formData.append("image", await compressImage(image, 2_000_000));
      }
      await fetcher.submit(formData, {
        method: "POST",
        action: "/compose",
        encType: "multipart/form-data",
      });
    },
  });
  const isSubmitting = submitter.isPending || fetcher.state !== "idle";
  const [imageCount, setImageCount] = useState(0);
  const [text, setText] = useState("");
  const [link, setLink] = useState<string>();
  const [removedLink, setRemovedLink] = useState<string>();

  useEffect(() => {
    const timer = setTimeout(() => setLink(findUrl(text)), 500);
    return () => clearTimeout(timer);
  }, [text]);

  const { data: linkCard } = useQuery({
    queryKey: ["link-card", link],
    queryFn: () =>
      fetchJson<LinkCardDto | null>(
        `/api/link-card?${new URLSearchParams({ url: link ?? "" })}`,
      ),
    enabled: link !== undefined,
    retry: false,
    staleTime: Infinity,
  });

  const mentionQuery = findMentionQuery(text);
  const [debouncedMentionQuery, setDebouncedMentionQuery] = useState<string>();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedMentionQuery(mentionQuery), 200);
    return () => clearTimeout(timer);
  }, [mentionQuery]);

  const { data: mentionSuggestions, isPending: isMentionPending } = useQuery({
    queryKey: ["search-typeahead", debouncedMentionQuery],
    queryFn: () =>
      fetchJson<AccountDto[]>(
        `/api/search-typeahead?${new URLSearchParams({ q: debouncedMentionQuery ?? "" })}`,
      ),
    enabled: debouncedMentionQuery !== undefined,
  });

  const isDirty = text.trim() !== "" || imageCount > 0;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !isSubmitting &&
      !uri &&
      currentLocation.pathname + currentLocation.search !==
        nextLocation.pathname + nextLocation.search,
  );

  const onPosted = useEffectEvent(() => {
    if (target?.type === "reply") {
      queryClient.setQueryData(
        minReplyCountKey(target.post.uri),
        (target.post.replyCount ?? 0) + 1,
      );
    }
    void goBack();
  });

  useEffect(() => {
    if (uri) onPosted();
  }, [uri]);

  return (
    <>
      <PostForm
        author={me}
        target={target}
        linkCard={link !== removedLink ? (linkCard ?? undefined) : undefined}
        mentionSuggestions={mentionQuery ? mentionSuggestions : []}
        isMentionLoading={!!mentionQuery && isMentionPending}
        onTextChange={setText}
        onImageCountChange={setImageCount}
        onRemoveLinkCard={() => setRemovedLink(link)}
        isSubmitting={isSubmitting}
        error={
          submitter.isError
            ? "読み込めない画像があります"
            : fetcher.data && "error" in fetcher.data
              ? fetcher.data.error
              : undefined
        }
        onSubmit={(formData, images) => {
          const url = findUrl(text);
          if (url && url !== removedLink) formData.set("linkCard", url);
          if (target) {
            formData.set("type", target.type);
            formData.set("uri", target.post.uri);
            formData.set("cid", target.post.cid);
            formData.set("rootUri", target.post.replyRoot?.uri ?? "");
            formData.set("rootCid", target.post.replyRoot?.cid ?? "");
          }
          submitter.mutate({ formData, images });
        }}
      />
      {blocker.state === "blocked" && (
        <DiscardPostDialog
          onDiscard={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </>
  );
}

function TargetedPostFormContainer({
  type,
  uri,
}: {
  type: ComposeType;
  uri: string;
}) {
  const { data: post, isError } = useQuery({
    queryKey: composeTargetKey(uri),
    queryFn: () => fetchTarget(uri),
    retry: false,
    staleTime: Infinity,
  });
  if (post) return <PostFormContainer target={{ type, post }} />;
  return (
    <>
      <PageHeader>
        <BackButton />
        <h1 className="text-title">{COMPOSE_TITLES[type]}</h1>
      </PageHeader>
      {isError ? (
        <p className="py-8 text-center text-label text-muted">
          投稿が見つかりません
        </p>
      ) : (
        <PostsSkeleton count={1} />
      )}
    </>
  );
}

export function ComposeContainer() {
  const [params] = useSearchParams();
  const type = params.has("reply") ? "reply" : "quote";
  const uri = params.get(type);
  return uri ? (
    <TargetedPostFormContainer key={uri} type={type} uri={uri} />
  ) : (
    <PostFormContainer key="new" />
  );
}

export function ComposeLink({
  className,
  children,
}: {
  className: string;
  children?: ReactNode;
}) {
  return (
    <Link to="/compose" data-write className={className} aria-label="新規投稿">
      <PenSquareIcon className="size-5" />
      {children}
    </Link>
  );
}
