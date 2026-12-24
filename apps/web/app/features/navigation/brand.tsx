import { Periscope } from "@/app/components/ui/periscope";

export function Brand({ serverHost }: { serverHost?: string }) {
  return (
    <div className="flex h-12 items-center gap-2">
      <Periscope className="size-8 shrink-0 text-on-frame-muted" />
      <div className="min-w-0">
        <div className="text-title">Subscope</div>
        {serverHost && (
          <div className="truncate text-caption text-on-frame-muted">
            {serverHost}
          </div>
        )}
      </div>
    </div>
  );
}
