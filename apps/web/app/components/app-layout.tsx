import { clsx } from "clsx";
import { type ReactNode, ViewTransition } from "react";
import { useLocation } from "react-router";

import { BottomTabsContainer } from "@/app/features/navigation/bottom-tabs-container";
import { GuestNav } from "@/app/features/navigation/guest-nav";
import { SideNavContainer } from "@/app/features/navigation/side-nav-container";
import { SplashContainer } from "@/app/features/navigation/splash-container";
import { WriteGateContainer } from "@/app/features/settings/write-gate-container";

type Props = {
  children: ReactNode;
  guest?: boolean;
  hideTabs?: boolean;
};

export const AppLayout = ({ children, guest, hideTabs }: Props) => {
  const { pathname } = useLocation();
  return (
    <ViewTransition
      key={pathname}
      default="none"
      enter="page-enter"
      exit="page-exit"
    >
      <div
        data-page
        className={clsx(
          `
            min-h-dvh
            lg:grid lg:justify-center lg:px-4
          `,
          guest
            ? `
              bg-frame
              lg:grid-cols-[minmax(0,27rem)_40rem] lg:gap-16
            `
            : "lg:grid-cols-[15rem_minmax(0,var(--container-main))] lg:gap-8",
        )}
      >
        <WriteGateContainer>
          {!guest && <SplashContainer />}
          <aside
            className={clsx(
              `
                hidden text-on-frame
                lg:sticky lg:top-0 lg:block lg:h-dvh
              `,
              !guest && "[view-transition-name:nav]",
            )}
          >
            {guest ? <GuestNav placement="side" /> : <SideNavContainer />}
          </aside>
          <main
            className="
              min-h-dvh bg-surface pb-28 [--header-bottom:3.25rem]
              max-lg:has-[header[data-visible=false]]:[--header-bottom:0px]
              lg:pb-0 lg:[--header-bottom:6rem]
              lg:has-[header[data-mobile-only]]:[--header-bottom:1.5rem]
            "
          >
            <div
              className="
                frame-corners sticky top-0 z-nav hidden h-6 bg-frame
                lg:block
              "
            />
            {guest && <GuestNav placement="header" />}
            {children}
          </main>
          {guest ? (
            <GuestNav placement="bottom" />
          ) : (
            !hideTabs && <BottomTabsContainer />
          )}
        </WriteGateContainer>
      </div>
    </ViewTransition>
  );
};
