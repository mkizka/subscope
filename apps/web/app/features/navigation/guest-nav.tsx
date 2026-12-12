import { Link } from "react-router";

import { buttonClass } from "@/app/components/ui/button";

function LoginLinks({ size }: { size?: "sm" }) {
  return (
    <>
      <Link
        to="/login"
        state={{ tab: "register" }}
        className={buttonClass({ variant: "secondary", size })}
      >
        新規登録
      </Link>
      <Link to="/login" className={buttonClass({ size })}>
        ログイン
      </Link>
    </>
  );
}

function SideNav() {
  return (
    <nav className="flex flex-col gap-4 p-4">
      <div className="flex items-center gap-2 px-3 text-title">
        <img
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt=""
          className="size-8"
        />
        Subscope
      </div>
      <p className="px-3 text-label">
        ログインすると、フォロー中のタイムラインや通知を使えます
      </p>
      <div className="flex flex-col-reverse gap-3">
        <LoginLinks />
      </div>
    </nav>
  );
}

function Header() {
  return (
    <header
      className="
        sticky top-0 z-sticky grid h-14 grid-cols-3 items-center border-b
        border-line bg-surface px-4
        lg:hidden
      "
    >
      <img
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        alt="Subscope"
        className="col-start-2 mx-auto size-8"
      />
    </header>
  );
}

function BottomBar() {
  return (
    <nav
      aria-label="ログイン"
      className="
        fixed inset-x-0 bottom-0 z-nav flex items-center gap-2 border-t
        border-line bg-surface px-4 py-3
        lg:hidden
      "
    >
      <p className="flex-1 text-label">このサーバーに参加する</p>
      <LoginLinks />
    </nav>
  );
}

export function GuestNav({
  placement,
}: {
  placement: "side" | "header" | "bottom";
}) {
  if (placement === "side") return <SideNav />;
  if (placement === "header") return <Header />;
  return <BottomBar />;
}
