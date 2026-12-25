import { ArrowLeftIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button, buttonClass } from "./ui/button";

function useScrollingUp() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setVisible(y < last || y < 64);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return visible;
}

export function BackLink({ to }: { to: string }) {
  return (
    <span className="-ml-2.5">
      <Link
        to={to}
        aria-label="戻る"
        className={buttonClass({ variant: "ghost" })}
      >
        <ArrowLeftIcon className="size-6" />
      </Link>
    </span>
  );
}

export function useGoBack() {
  const navigate = useNavigate();
  return () =>
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    window.history.state?.idx > 0 ? navigate(-1) : navigate("/");
}

export function BackButton() {
  const goBack = useGoBack();
  return (
    <span className="-ml-2.5">
      <Button variant="ghost" aria-label="戻る" onClick={goBack}>
        <ArrowLeftIcon className="size-6" />
      </Button>
    </span>
  );
}

type Props = {
  children: ReactNode;
  mobileOnly?: boolean;
};

export function PageHeader({ children, mobileOnly }: Props) {
  const scrollingUp = useScrollingUp();
  return (
    <header
      data-visible={scrollingUp}
      data-mobile-only={mobileOnly}
      className="
        frame-corners sticky top-0 z-sticky mb-2 flex h-16 items-center gap-2
        bg-frame px-4 text-on-frame transition-[top]
        data-mobile-only:mb-0
        data-[visible=false]:-top-16
        lg:top-6! lg:mb-0 lg:h-18 lg:border-b lg:border-line lg:bg-surface
        lg:px-6 lg:text-ink
        lg:after:hidden
        lg:data-mobile-only:hidden
      "
    >
      {children}
    </header>
  );
}
