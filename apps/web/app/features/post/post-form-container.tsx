import { useQuery } from "@tanstack/react-query";
import { PenSquareIcon } from "lucide-react";
import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFetcher } from "react-router";
import { z } from "zodV4";

import { useMe } from "@/app/features/navigation/side-nav-container";
import { fetchJson } from "@/app/lib/fetch-json";
import type { action } from "@/app/routes/_index";
import type { AccountDto } from "@/app/server/application/dto/account";
import type { LinkCardDto } from "@/app/server/application/post/get-link-card-use-case";

import {
  type ComposePost,
  countGraphemes,
  MAX_IMAGES,
  MAX_POST_LENGTH,
  PostForm,
  REPLY_RULES,
} from "./post-form";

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

export type ComposeTarget = {
  type: "reply" | "quote";
  uri: string;
  cid: string;
  post: ComposePost;
  root?: { uri: string; cid: string };
  onPosted?: () => void;
};

type OpenCompose = (target?: ComposeTarget) => void;

const ComposeContext = createContext<OpenCompose>(() => {});

export const useCompose = () => use(ComposeContext);

function PostFormDialogContainer({
  target,
  onClose,
}: {
  target?: ComposeTarget;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const me = useMe();
  const fetcher = useFetcher<typeof action>();
  const uri =
    fetcher.data && "uri" in fetcher.data ? fetcher.data.uri : undefined;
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

  useEffect(() => ref.current?.showModal(), []);

  useEffect(() => {
    if (!uri) return;
    target?.onPosted?.();
    ref.current?.close();
  }, [uri, target]);

  return (
    <PostForm
      ref={ref}
      onClose={onClose}
      author={me}
      target={target}
      linkCard={link !== removedLink ? (linkCard ?? undefined) : undefined}
      mentionSuggestions={mentionQuery ? mentionSuggestions : []}
      isMentionLoading={!!mentionQuery && isMentionPending}
      onTextChange={setText}
      onRemoveLinkCard={() => setRemovedLink(link)}
      onCancel={() => ref.current?.close()}
      isSubmitting={fetcher.state !== "idle"}
      error={
        fetcher.data && "error" in fetcher.data ? fetcher.data.error : undefined
      }
      onSubmit={(formData) => {
        const url = findUrl(text);
        if (url && url !== removedLink) formData.set("linkCard", url);
        if (target) {
          formData.set("type", target.type);
          formData.set("uri", target.uri);
          formData.set("cid", target.cid);
          formData.set("rootUri", target.root?.uri ?? "");
          formData.set("rootCid", target.root?.cid ?? "");
        }
        return fetcher.submit(formData, {
          method: "POST",
          action: "/?index",
          encType: "multipart/form-data",
        });
      }}
    />
  );
}

export function ComposeProvider({ children }: { children: ReactNode }) {
  const [compose, setCompose] = useState<{ target?: ComposeTarget }>();
  return (
    <ComposeContext value={(target) => setCompose({ target })}>
      {children}
      {compose && (
        <PostFormDialogContainer
          target={compose.target}
          onClose={() => setCompose(undefined)}
        />
      )}
    </ComposeContext>
  );
}

export function ComposeButton({
  className,
  children,
}: {
  className: string;
  children?: ReactNode;
}) {
  const openCompose = useCompose();
  return (
    <button
      type="button"
      className={className}
      aria-label="新規投稿"
      onClick={() => openCompose()}
    >
      <PenSquareIcon className="size-5" />
      {children}
    </button>
  );
}
