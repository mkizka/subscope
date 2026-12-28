import { useQueryClient } from "@tanstack/react-query";
import { type MouseEvent, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { AppLayout } from "@/app/components/app-layout";
import { PageHeader } from "@/app/components/page-header";
import { Tabs } from "@/app/components/ui/tabs";
import { DrawerContainer } from "@/app/features/navigation/drawer-container";
import { BackfillBannerContainer } from "@/app/features/timeline/backfill-banner-container";
import { FollowingEmpty } from "@/app/features/timeline/following-empty";
import { TimelineFeedContainer } from "@/app/features/timeline/timeline-feed-container";
import { useReloadTimeline } from "@/app/lib/use-reload-timeline";

export function TimelinePage({
  defaultLocal = false,
  guest = false,
}: {
  defaultLocal?: boolean;
  guest?: boolean;
}) {
  const { key } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [localTab, setLocalTab] = useState(
    () => defaultLocal || !!queryClient.getQueryData(["local-tab", key]),
  );

  useEffect(() => {
    queryClient.setQueryDefaults(["local-tab"], { gcTime: Infinity });
    queryClient.setQueryData(["local-tab", key], localTab);
  }, [queryClient, key, localTab]);

  const local = guest || localTab;
  const reloadTimeline = useReloadTimeline();
  const select = (value: boolean) => {
    if (value === local) {
      reloadTimeline();
      return;
    }
    window.scrollTo({ top: 0 });
    setLocalTab(value);
  };
  const openLogin = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void navigate("/login");
  };
  return (
    <AppLayout guest={guest}>
      {!guest && (
        <PageHeader>
          <DrawerContainer />
          <Tabs
            onFrame
            tabs={[
              {
                label: "フォロー中",
                selected: !local,
                onClick: () => select(false),
              },
              {
                label: "ローカル",
                selected: local,
                onClick: () => select(true),
              },
            ]}
          />
        </PageHeader>
      )}
      {!local && <BackfillBannerContainer />}
      <div onClickCapture={guest ? openLogin : undefined}>
        <TimelineFeedContainer
          local={local}
          empty={
            local ? undefined : (
              <FollowingEmpty onShowLocal={() => setLocalTab(true)} />
            )
          }
        />
      </div>
    </AppLayout>
  );
}
