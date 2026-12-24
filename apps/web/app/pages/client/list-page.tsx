import { AppLayout } from "@/app/components/app-layout";
import { ListDetailContainer } from "@/app/features/list/list-detail-container";

type Props = {
  handle: string;
  rkey: string;
};

export function ListPage({ handle, rkey }: Props) {
  return (
    <AppLayout>
      <ListDetailContainer handle={handle} rkey={rkey} />
    </AppLayout>
  );
}
