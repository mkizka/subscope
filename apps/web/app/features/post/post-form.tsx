import { getFormProps, useForm } from "@conform-to/react";
import { clsx } from "clsx";
import { Globe, X } from "lucide-react";
import { useRef, useState } from "react";
import { Form } from "react-router";

import { LoadingSpinner } from "@/app/components/loading-spinner";
import { BackButton, PageHeader } from "@/app/components/page-header";
import { Avatar } from "@/app/components/ui/avatar";
import { Button, buttonClass } from "@/app/components/ui/button";
import { shortenUrls } from "@/app/lib/short-url";
import { useHydrated } from "@/app/lib/use-hydrated";
import type { AccountDto } from "@/app/server/application/dto/account";

import { AltDialog } from "./alt-dialog";
import {
  ExternalCard,
  formatRelativeTime,
  type PostCardProps,
  QuotedPost,
} from "./post-card";

export const MAX_POST_LENGTH = 300;
export const MAX_IMAGES = 4;

export const countPostLength = (text: string) =>
  [...new Intl.Segmenter().segment(shortenUrls(text.trimEnd()))].length;

export const REPLY_RULES = [
  { rule: "follower", label: "フォロワー" },
  { rule: "following", label: "フォロー中" },
  { rule: "mention", label: "メンションした人" },
] as const;

export type ReplyRule = (typeof REPLY_RULES)[number]["rule"];

export type ComposePost = Pick<
  PostCardProps,
  "authorAvatar" | "authorDisplayName" | "authorHandle" | "text" | "indexedAt"
>;

export const COMPOSE_TITLES = { reply: "返信", quote: "引用" };

function Author({
  displayName,
  handle,
  indexedAt,
}: {
  displayName?: string;
  handle?: string;
  indexedAt?: string;
}) {
  const hydrated = useHydrated();
  return (
    <div className="flex items-baseline gap-2 text-label">
      <span className="truncate font-bold">{displayName || handle}</span>
      <span className="truncate text-muted">@{handle}</span>
      {indexedAt && hydrated && (
        <span className="shrink-0 text-muted">
          {formatRelativeTime(indexedAt)}
        </span>
      )}
    </div>
  );
}

type Props = {
  isSubmitting: boolean;
  error?: string;
  author?: { avatarUrl?: string; displayName?: string; handle?: string };
  target?: { type: "reply" | "quote"; post: ComposePost };
  linkCard?: PostCardProps["external"];
  mentionSuggestions?: AccountDto[];
  isMentionLoading?: boolean;
  onTextChange?: (text: string) => void;
  onImageCountChange?: (count: number) => void;
  onRemoveLinkCard?: () => void;
  onSubmit: (formData: FormData, images: File[]) => void;
};

export function PostForm({
  isSubmitting,
  error,
  author,
  target,
  linkCard,
  mentionSuggestions = [],
  isMentionLoading,
  onTextChange,
  onImageCountChange,
  onRemoveLinkCard,
  onSubmit,
}: Props) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const changeText = (value: string) => {
    setText(value);
    onTextChange?.(value);
  };
  const [allow, setAllow] = useState<ReplyRule[]>();
  const [showRules, setShowRules] = useState(false);
  const canSetReplyRules = target?.type !== "reply";
  const [images, setImages] = useState<
    { file: File; url: string; alt: string }[]
  >([]);
  const changeImages = (value: typeof images) => {
    setImages(value);
    onImageCountChange?.(value.length);
  };
  const [editingAlt, setEditingAlt] = useState<number>();
  const length = countPostLength(text);
  const [form] = useForm({
    onSubmit(e, { formData }) {
      e.preventDefault();
      images.forEach(({ alt }) => formData.append("alt", alt));
      if (canSetReplyRules && allow) {
        formData.set("threadgate", "on");
        allow.forEach((rule) => formData.append("allow", rule));
      }
      onSubmit(
        formData,
        images.map(({ file }) => file),
      );
    },
  });

  return (
    <>
      <PageHeader>
        <BackButton />
        <h1 className="text-title">
          {target ? COMPOSE_TITLES[target.type] : "新規投稿"}
        </h1>
        <div className="ml-auto">
          <Button
            data-write
            type="submit"
            form={form.id}
            variant="header"
            loading={isSubmitting}
            disabled={
              (text.trim() === "" && images.length === 0) ||
              length > MAX_POST_LENGTH
            }
          >
            {target?.type === "reply" ? "返信" : "投稿"}
          </Button>
        </div>
      </PageHeader>
      <Form
        {...getFormProps(form)}
        className="
          flex flex-col gap-2 p-4
          lg:p-6
        "
      >
        {target?.type === "reply" && (
          <article aria-label="返信先" className="flex gap-3">
            <div className="flex flex-col items-center gap-1">
              <Avatar src={target.post.authorAvatar} />
              <div className="w-0.5 flex-1 bg-line" />
            </div>
            <div className="min-w-0 flex-1 pb-3">
              <Author
                displayName={target.post.authorDisplayName}
                handle={target.post.authorHandle}
                indexedAt={target.post.indexedAt}
              />
              <p className="line-clamp-3 wrap-break-word whitespace-pre-wrap">
                {target.post.text}
              </p>
            </div>
          </article>
        )}
        <div className="flex gap-3">
          <Avatar src={author?.avatarUrl} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {author && (
              <Author displayName={author.displayName} handle={author.handle} />
            )}
            <textarea
              ref={textareaRef}
              placeholder="いまどうしてる？"
              name="text"
              aria-label="投稿内容"
              rows={4}
              autoFocus
              className="
                field-sizing-content min-h-[4lh] resize-none bg-transparent
                text-input outline-none
              "
              value={text}
              onChange={(e) => changeText(e.target.value)}
            />
            {isMentionLoading && (
              <div className="rounded-xl border border-line">
                <LoadingSpinner label="候補を読み込み中" />
              </div>
            )}
            {mentionSuggestions.length > 0 && (
              <ul
                aria-label="メンションの候補"
                className="overflow-hidden rounded-xl border border-line"
              >
                {mentionSuggestions.map((account) => (
                  <li key={account.did}>
                    <button
                      type="button"
                      className={`
                        flex w-full items-center gap-3 px-4 py-2 text-left
                        hover:bg-surface-2
                      `}
                      onClick={() => {
                        changeText(
                          text.replace(/@[\w.-]+$/, `@${account.handle} `),
                        );
                        textareaRef.current?.focus();
                      }}
                    >
                      <Avatar src={account.avatarUrl} size="sm" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-body">
                          {account.displayName || account.handle}
                        </span>
                        <span className="truncate text-label text-muted">
                          {account.handle}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {images.map(({ file, url, alt }, i) => (
                  <div
                    key={url}
                    className="relative overflow-hidden rounded-xl"
                  >
                    <img
                      src={url}
                      alt=""
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`画像${i + 1}のALTを編集`}
                      className={clsx(
                        `
                          absolute bottom-2 left-2 h-6 rounded-full border px-2
                          text-caption
                        `,
                        alt
                          ? "border-line bg-surface text-ink"
                          : "border-brand bg-brand font-bold text-on-brand",
                      )}
                      onClick={() => setEditingAlt(i)}
                    >
                      {alt ? "ALT" : "+ ALT"}
                    </button>
                    <button
                      type="button"
                      aria-label={`画像${i + 1}を削除`}
                      className={`
                        absolute top-2 right-2 flex size-8 items-center
                        justify-center rounded-full border border-line
                        bg-surface text-ink
                      `}
                      onClick={() =>
                        changeImages(images.filter((it) => it.file !== file))
                      }
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {linkCard && images.length === 0 && target?.type !== "quote" && (
              <div className="relative">
                <ExternalCard external={linkCard} />
                <button
                  type="button"
                  aria-label="リンクカードを外す"
                  className={`
                    absolute top-4 right-2 flex size-8 items-center
                    justify-center rounded-full border border-line bg-surface
                    text-ink
                  `}
                  onClick={onRemoveLinkCard}
                >
                  <X className="size-4" />
                </button>
              </div>
            )}
            {target?.type === "quote" && <QuotedPost quote={target.post} />}
          </div>
        </div>
        <div
          className={`
            flex flex-wrap items-center gap-2 border-t border-line pt-3
            text-label text-muted
          `}
        >
          <label
            className={clsx(
              buttonClass({ variant: "secondary", size: "sm" }),
              images.length >= MAX_IMAGES && "pointer-events-none opacity-50",
            )}
          >
            画像を追加
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              disabled={images.length >= MAX_IMAGES}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])].map((file) => ({
                  file,
                  url: URL.createObjectURL(file),
                  alt: "",
                }));
                changeImages([...images, ...files].slice(0, MAX_IMAGES));
                e.target.value = "";
              }}
            />
          </label>
          {canSetReplyRules && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-expanded={showRules}
              onClick={() => setShowRules(!showRules)}
            >
              <Globe className="size-4" />
              {allow === undefined
                ? "誰でも返信できます"
                : allow.length === 0
                  ? "返信不可"
                  : "一部の人が返信できます"}
            </Button>
          )}
          {error && <span className="text-danger">{error}</span>}
          <span
            className={clsx(
              "ml-auto",
              length > MAX_POST_LENGTH && "text-danger",
            )}
          >
            {length}/{MAX_POST_LENGTH}
          </span>
        </div>
        {canSetReplyRules && showRules && (
          <fieldset
            className={`flex flex-wrap items-center gap-3 text-label text-muted`}
          >
            <legend className="sr-only">返信できる人</legend>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                checked={allow === undefined}
                onChange={() => setAllow(undefined)}
              />
              誰でも
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                checked={allow?.length === 0}
                onChange={() => setAllow([])}
              />
              返信不可
            </label>
            {REPLY_RULES.map(({ rule, label }) => (
              <label key={rule} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={allow?.includes(rule) ?? false}
                  onChange={(e) => {
                    const next = (allow ?? []).filter((r) => r !== rule);
                    if (e.target.checked) next.push(rule);
                    setAllow(next.length > 0 ? next : undefined);
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}
      </Form>
      {editingAlt !== undefined && images[editingAlt] && (
        <AltDialog
          imageUrl={images[editingAlt].url}
          defaultValue={images[editingAlt].alt}
          onClose={() => setEditingAlt(undefined)}
          onSave={(alt) => {
            setImages(
              images.map((it, i) => (i === editingAlt ? { ...it, alt } : it)),
            );
            setEditingAlt(undefined);
          }}
        />
      )}
    </>
  );
}
