import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";

import { InfiniteScrollTrigger } from "@/app/components/infinite-scroll-trigger";
import { LoadingSpinner } from "@/app/components/loading-spinner";
import { BackButton, PageHeader } from "@/app/components/page-header";
import { PostsSkeleton } from "@/app/components/posts-skeleton";
import { StickyTabs } from "@/app/components/ui/tabs";
import { FollowButtonContainer } from "@/app/features/account/follow-button-container";
import { ListsContainer } from "@/app/features/list/lists-container";
import { TimelineFeed } from "@/app/features/timeline/timeline-feed";
import { fetchJson } from "@/app/lib/fetch-json";
import { hasSensitiveLabel } from "@/app/lib/sensitive-labels";
import type { loader } from "@/app/routes/api.profile.$handle";

import { IncompleteNotice } from "./incomplete-notice";
import { ProfileEditDialogContainer } from "./profile-edit-dialog-container";
import { ProfileHeader } from "./profile-header";
import { ProfileMenuContainer } from "./profile-menu-container";

type ProfileResponse = Awaited<ReturnType<typeof loader>>["data"];

const tabs = [
  ["posts", "投稿"],
  ["media", "メディア"],
  ["likes", "いいね"],
  ["replies", "リプライ"],
  ["video", "動画"],
  ["lists", "リスト"],
] as const;

type Props = {
  handle: string;
};

export function ProfileContainer({ handle }: Props) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("posts");
  const postsTab = tab === "lists" ? "posts" : tab;
  const {
    data: pages,
    isPlaceholderData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["profile", handle, postsTab],
    queryFn: ({ pageParam }) =>
      fetchJson<ProfileResponse>(
        `/api/profile/${handle}?${new URLSearchParams({ tab: postsTab, ...(pageParam && { cursor: pageParam }) })}`,
      ),
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor,
    placeholderData: keepPreviousData,
    throwOnError: true,
  });

  const data = pages?.pages[0];
  const { profile } = data ?? {};
  const sensitive = hasSensitiveLabel(profile?.labels?.map(({ val }) => val));
  return (
    <>
      <PageHeader mobileOnly>
        <BackButton />
        <h1 className="truncate text-title">
          {profile ? profile.displayName || profile.handle : ""}
        </h1>
      </PageHeader>
      <ProfileHeader
        loading={!data}
        displayName={profile?.displayName}
        handle={profile?.handle ?? handle}
        avatarUrl={sensitive ? undefined : profile?.avatar}
        bannerUrl={sensitive ? undefined : profile?.banner}
        description={profile?.description}
        links={profile?.links}
        followsCount={profile && (profile.followsCount ?? 0)}
        followersCount={profile && (profile.followersCount ?? 0)}
        backfillStatus={data?.backfillStatus}
        untracked={!!data && !data.backfillStatus}
        followedBy={!!profile?.viewer?.followedBy}
        knownFollowers={profile?.viewer?.knownFollowers}
        action={
          profile && (
            <div className="flex items-center gap-2">
              {data?.isSelf ? (
                <ProfileEditDialogContainer
                  displayName={profile.displayName}
                  description={profile.description}
                />
              ) : (
                <FollowButtonContainer
                  did={profile.did}
                  viewerFollowing={profile.viewer?.following}
                />
              )}
              <ProfileMenuContainer did={profile.did} handle={profile.handle} />
            </div>
          )
        }
      />
      {data && (
        <StickyTabs
          collapsible
          tabs={tabs.map(([value, label]) => ({
            label,
            selected: tab === value,
            onClick: () => setTab(value),
          }))}
        />
      )}
      {data && !data.backfillStatus && <IncompleteNotice />}
      {tab === "lists" ? (
        <ListsContainer handle={handle} />
      ) : pages && data && !isPlaceholderData ? (
        // ponytail: 返信・引用は投稿欄のあるタイムラインでだけ動く。全体ページに投稿欄を置くときにつなぐ
        <>
          <TimelineFeed posts={pages.pages.flatMap((page) => page.posts)} />
          {hasNextPage && (
            <LoadingSpinner label="続きを読み込み中">
              <InfiniteScrollTrigger
                onIntersect={() => void fetchNextPage({ cancelRefetch: false })}
                enabled={!isFetchingNextPage}
              />
            </LoadingSpinner>
          )}
        </>
      ) : (
        <PostsSkeleton />
      )}
    </>
  );
}
