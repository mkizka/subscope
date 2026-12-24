import { AppLayout } from "@/app/components/app-layout";
import { ReactorsContainer } from "@/app/features/thread/reactors-container";

type Props = {
  handle: string;
  rkey: string;
  kind: "liked-by" | "reposted-by";
};

export function ReactorsPage(props: Props) {
  return (
    <AppLayout>
      <ReactorsContainer {...props} />
    </AppLayout>
  );
}
