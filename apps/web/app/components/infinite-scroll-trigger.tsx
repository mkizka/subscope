import { useCallback, useEffect, useRef } from "react";

import { Button } from "./ui/button";

type Props = {
  onIntersect: () => void;
  enabled?: boolean;
  failed?: boolean;
};

export function InfiniteScrollTrigger({
  onIntersect,
  enabled = true,
  failed = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      if (entries[0]?.isIntersecting && enabled) {
        onIntersect();
      }
    },
    [onIntersect, enabled],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(handleIntersect, {
      rootMargin: "0px 0px 200% 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [handleIntersect, failed]);

  if (failed) {
    return (
      <div className="flex justify-center py-6">
        <Button variant="secondary" onClick={onIntersect}>
          続きを読み込む
        </Button>
      </div>
    );
  }

  return <div ref={ref} />;
}
