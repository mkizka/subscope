import { clsx } from "clsx";

import { ImageViewer, useImageViewer } from "@/app/components/ui/image-viewer";

export type PostImage = {
  thumb: string;
  fullsize: string;
  alt: string;
  aspectRatio?: { width: number; height: number };
};

export function PostImages({ images }: { images: PostImage[] }) {
  const { viewing, openViewer } = useImageViewer();
  const scrollable = images.length >= 5;
  return (
    <>
      <div
        className={clsx(
          "relative mt-2 gap-1",
          scrollable ? "flex snap-x snap-mandatory overflow-x-auto" : "grid",
          !scrollable && images.length > 1 && "grid-cols-2",
        )}
      >
        {images.map((image, i) => (
          <button
            key={image.thumb}
            type="button"
            className={clsx(
              "cursor-zoom-in",
              scrollable && "w-2/5 shrink-0 snap-start",
            )}
            onClick={() =>
              openViewer(
                images.map(({ fullsize, alt }) => ({ src: fullsize, alt })),
                i,
              )
            }
          >
            <img
              src={image.thumb}
              alt={image.alt}
              style={
                images.length === 1 && image.aspectRatio
                  ? {
                      aspectRatio: `${image.aspectRatio.width} / ${image.aspectRatio.height}`,
                    }
                  : undefined
              }
              className={clsx(
                "w-full rounded-2xl object-cover",
                images.length > 1 ? "aspect-square" : "max-h-[80vh]",
              )}
            />
          </button>
        ))}
      </div>
      {viewing && <ImageViewer {...viewing} />}
    </>
  );
}
