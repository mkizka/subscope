import { useState } from "react";

import { ThreeColumnLayout } from "@/app/components/three-column-layout";
import { Tabs } from "@/app/components/ui/tabs";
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
  const [localTab, setLocalTab] = useState(defaultLocal);
  const local = guest || localTab;
  const reloadTimeline = useReloadTimeline();
  const select = (value: boolean) =>
    value === local ? reloadTimeline() : setLocalTab(value);
  return (
    <ThreeColumnLayout guest={guest}>
      <Tabs
        tabs={[
          ...(guest
            ? []
            : [
                {
                  label: "フォロー中",
                  selected: !local,
                  onClick: () => select(false),
                },
              ]),
          { label: "ローカル", selected: local, onClick: () => select(true) },
        ]}
      />
      {!local && <BackfillBannerContainer />}
      <TimelineFeedContainer
        local={local}
        empty={
          local ? undefined : (
            <FollowingEmpty onShowLocal={() => setLocalTab(true)} />
          )
        }
      />
    </ThreeColumnLayout>
  );
}
