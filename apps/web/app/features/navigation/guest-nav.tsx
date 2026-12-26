import { ChevronRightIcon } from "lucide-react";
import { Link } from "react-router";

import { buttonClass } from "@/app/components/ui/button";
import { Periscope } from "@/app/components/ui/periscope";
import { AboutDialog } from "@/app/features/server/about-dialog";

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
          くわしく
          <ChevronRightIcon className="size-4" />
        </button>
      )}
    </AboutDialog>
  );
}

function GuestSide() {
  return (
    <div className="relative flex h-full flex-col overflow-hidden pt-18 pb-6">
      <h1 className="text-hero">Subscope</h1>
      <p className="mt-3 text-body">
        最小限のデータでBlueskyと連携する、
        <br />
        実験的な分散SNS実装です。
      </p>
      <AboutButton />
      <nav aria-label="ログイン" className="mt-6 flex gap-3">
        <LoginLinks />
      </nav>
      <Periscope
        rising
        className="mt-8 min-h-0 w-full max-w-125 flex-1 text-scope"
      />
    </div>
  );
}

function GuestHero() {
  return (
    <header
      className="
        relative mb-2 h-37 bg-frame px-4 pt-5 text-on-frame
        lg:hidden
      "
    >
      <div className="absolute inset-0 overflow-hidden">
        <Periscope
          rising
          className="absolute right-2 bottom-4 size-30 text-scope"
        />
      </div>
      <div className="relative">
        <h1 className="text-hero">Subscope</h1>
        <p className="mt-1 text-label">
          最小限のデータで
          <br />
          Blueskyと連携する分散SNS
        </p>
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
