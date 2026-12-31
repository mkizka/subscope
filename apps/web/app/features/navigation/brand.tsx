import { Periscope } from "@/app/components/ui/periscope";

export function Brand({ serverDid }: { serverDid?: string }) {
  return (
    <div className="flex h-12 items-center gap-2">
      <Periscope className="size-8 shrink-0 text-on-frame-muted" />
      <div className="min-w-0">
        <div className="text-title">Subscope</div>
        {serverDid && (
          <div className="truncate text-caption text-on-frame-muted">
            {serverDid}
          </div>
        )}
      </div>
    </div>
  );
}
