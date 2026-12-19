import { EyeOffIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

import { type PostImage, PostImages } from "./post-images";
import { PostVideo, type PostVideoData } from "./post-video";

const sensitiveLabels = new Set(["porn", "sexual", "nudity", "graphic-media"]);

export function PostMedia({
  images,
  video,
  labels,
  children,
}: {
  images?: PostImage[];
  video?: PostVideoData;
  labels?: string[];
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  if (!images && !video && !children) return null;
  if (!shown && labels?.some((label) => sensitiveLabels.has(label))) {
    return (
      <div
        className="
          relative mt-2 flex items-center gap-2 rounded-xl border border-line
          px-3 py-2 text-label text-muted
        "
      >
        <EyeOffIcon className="size-4 shrink-0" />
        <span className="flex-1">センシティブな可能性があるメディア</span>
        <button
          type="button"
          className="
            font-bold text-brand
            hover:underline
          "
          onClick={() => setShown(true)}
        >
          表示
        </button>
      </div>
    );
  }
  return (
    <>
      {images && <PostImages images={images} />}
      {video && <PostVideo video={video} />}
      {children}
    </>
  );
}
