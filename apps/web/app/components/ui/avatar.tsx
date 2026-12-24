import { clsx } from "clsx";
import { User } from "lucide-react";
import type { ReactNode } from "react";

const SIZES = {
  xs: "size-6",
  sm: "size-8",
  md: "size-10",
  post: "size-10 lg:size-12",
  lg: "size-12",
  xl: "size-22",
};
const ICON_SIZES = {
  xs: "size-4",
  sm: "size-4",
  md: "size-6",
  post: "size-6",
  lg: "size-6",
  xl: "size-12",
};

type Props = {
  src?: string;
  size?: keyof typeof SIZES;
  icon?: ReactNode;
};

const toThumbnail = (src: string) =>
  src.replace("/img/avatar/plain/", "/img/avatar_thumbnail/plain/");

export function Avatar({ src, size = "md", icon }: Props) {
  return (
    <span
      className={clsx(
        `
          flex shrink-0 items-center justify-center overflow-hidden
          rounded-avatar bg-groove
        `,
        SIZES[size],
      )}
    >
      {src ? (
        <img src={toThumbnail(src)} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-muted" data-testid="avatar-fallback">
          {icon ?? <User className={ICON_SIZES[size]} />}
        </span>
      )}
    </span>
  );
}
