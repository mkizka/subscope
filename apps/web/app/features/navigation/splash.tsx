import { Periscope } from "@/app/components/ui/periscope";

export function Splash({ leaving }: { leaving: boolean }) {
  return (
    <div
      data-testid="splash"
      className={`
        fixed inset-0 z-overlay flex flex-col items-center justify-center gap-4
        bg-frame text-on-frame transition-opacity duration-300
        ${leaving ? "pointer-events-none opacity-0" : ""}
      `}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-frame-2"
      >
        <div className="h-full w-1/3 animate-progress bg-sky" />
      </div>
      <Periscope className="size-20 text-on-frame-muted" />
      <div className="text-title">Subscope</div>
    </div>
  );
}
