import { useRef } from "react";

import { PageHeader } from "@/app/components/page-header";
import { ListsSkeleton } from "@/app/components/rows-skeleton";
import { Button } from "@/app/components/ui/button";
import { DrawerContainer } from "@/app/features/navigation/drawer-container";
import { useMe } from "@/app/features/navigation/side-nav-container";

import { ListFormContainer } from "./list-form-container";
import { ListsContainer } from "./lists-container";

export function MyListsContainer() {
  const me = useMe();
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <PageHeader>
        <DrawerContainer />
        <h1 className="flex-1 text-title">リスト</h1>
        <Button size="sm" data-write onClick={() => ref.current?.showModal()}>
          新しいリスト
        </Button>
      </PageHeader>
      <ListFormContainer
        ref={ref}
        title="新しいリスト"
        submitLabel="作成する"
      />
      {me?.profileId ? (
        <ListsContainer handle={me.profileId} />
      ) : (
        <ListsSkeleton />
      )}
    </>
  );
}
