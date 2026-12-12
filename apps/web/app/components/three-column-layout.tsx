import type { ReactNode } from "react";

import { BottomTabsContainer } from "@/app/features/navigation/bottom-tabs-container";
import { GuestNav } from "@/app/features/navigation/guest-nav";
import { MobileHeaderContainer } from "@/app/features/navigation/mobile-header-container";
import { SideNavContainer } from "@/app/features/navigation/side-nav-container";
import { SplashContainer } from "@/app/features/navigation/splash-container";
import { ComposeButton } from "@/app/features/post/post-form-container";
import { SidebarSearchContainer } from "@/app/features/search/sidebar-search-container";
import { ServerCard } from "@/app/features/server/server-card";

type Props = {
  children: ReactNode;
  hideServerCard?: boolean;
  hideSearch?: boolean;
  hideCompose?: boolean;
  guest?: boolean;
};

export const ThreeColumnLayout = ({
  children,
  hideServerCard,
  hideSearch,
  hideCompose,
  guest,
}: Props) => {
  return (
    <div
      className="
        flex min-h-screen justify-center bg-surface text-ink
        lg:grid
        lg:grid-cols-[minmax(15rem,1fr)_minmax(0,var(--container-main))_minmax(20rem,1fr)]
      "
    >
      {!guest && <SplashContainer />}
      <aside
        className="
          hidden w-60 shrink-0 border-r border-line
          lg:sticky lg:top-0 lg:block lg:h-screen lg:justify-self-end
        "
      >
        {guest ? <GuestNav placement="side" /> : <SideNavContainer />}
      </aside>
      <main
        className="
          w-full max-w-main min-w-0 pb-40
          lg:pb-0
        "
      >
        {guest ? <GuestNav placement="header" /> : <MobileHeaderContainer />}
        {children}
        {!hideCompose && !guest && (
          <ComposeButton
            className="
              fixed right-4 bottom-20 z-nav flex size-14 items-center
              justify-center rounded-full bg-brand text-on-brand shadow-lg
              hover:opacity-90
              lg:hidden
            "
          />
        )}
        {guest ? <GuestNav placement="bottom" /> : <BottomTabsContainer />}
      </main>
      <aside
        className="
          hidden flex-col gap-4 border-line p-4
          lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-80 lg:shrink-0
          lg:justify-self-start lg:border-l
        "
      >
        {!hideSearch && !guest && <SidebarSearchContainer />}
        {!hideServerCard && !guest && <ServerCard />}
      </aside>
    </div>
  );
};
