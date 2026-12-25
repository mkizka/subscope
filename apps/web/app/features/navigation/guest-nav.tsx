import { ChevronRightIcon } from "lucide-react";
import { Link } from "react-router";

import { buttonClass } from "@/app/components/ui/button";
import { Periscope } from "@/app/components/ui/periscope";
import { AboutDialog } from "@/app/features/server/about-dialog";
import { useServerHost } from "@/app/lib/use-server-host";

import { Brand } from "./brand";

function LoginLinks() {
  return (
    <>
      <Link
        to="/login"
        state={{ tab: "register" }}
        className={buttonClass({ variant: "sky", size: "lg" })}
      >
        新規登録
      </Link>
      <Link
        to="/login"
        className={buttonClass({ variant: "frame", size: "lg" })}
      >
        ログイン
      </Link>
    </>
  );
}

function AboutButton() {
  return (
    <AboutDialog>
      {(open) => (
        <button
          type="button"
          className="
            flex h-10 w-fit items-center gap-1 text-label font-bold text-sky
            hover:underline
          "
          onClick={open}
        >
          Subscopeとは
          <ChevronRightIcon className="size-4" />
        </button>
      )}
    </AboutDialog>
  );
}

function GuestSide() {
  const serverHost = useServerHost();
  return (
    <div className="relative flex h-full flex-col overflow-hidden py-6">
      <Brand />
      <h1 className="mt-16 text-hero wrap-break-word">{serverHost}</h1>
      <nav aria-label="ログイン" className="mt-8 flex gap-3">
        <LoginLinks />
      </nav>
      <p className="mt-10 text-body">
        Subscopeは、最小限のデータでBlueskyと連携する、実験的な分散SNS実装です。
      </p>
      <AboutButton />
      <div className="mt-8 flex min-h-0 flex-1 items-start">
        <Periscope
          className="
            size-125 max-w-full shrink-0 text-scope
            motion-safe:animate-rise
          "
        />
      </div>
    </div>
  );
}

function GuestHero() {
  const serverHost = useServerHost();
  return (
    <header
      className="
        relative mb-2 h-37 bg-frame px-4 pt-5 text-on-frame
        lg:hidden
      "
    >
      <div className="absolute inset-0 overflow-hidden">
        <Periscope
          className="
            absolute -right-2 -bottom-8 size-30 text-scope
            motion-safe:animate-rise
          "
        />
      </div>
      <div className="relative">
        <p className="text-label font-bold text-sky">Subscope</p>
        <h1 className="truncate pr-24 text-hero">{serverHost}</h1>
        <AboutButton />
      </div>
      <div className="frame-corners absolute inset-x-0 bottom-0" />
    </header>
  );
}

function GuestBottomBar() {
  return (
    <nav
      aria-label="ログイン"
      className="
        fixed inset-x-0 bottom-0 z-nav grid grid-cols-2 gap-3 bg-frame p-4
        lg:hidden
      "
    >
      <LoginLinks />
    </nav>
  );
}

export function GuestNav({
  placement,
}: {
  placement: "side" | "header" | "bottom";
}) {
  if (placement === "side") return <GuestSide />;
  if (placement === "header") return <GuestHero />;
  return <GuestBottomBar />;
}
