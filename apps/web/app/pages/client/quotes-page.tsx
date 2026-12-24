import { AppLayout } from "@/app/components/app-layout";
import { QuotesContainer } from "@/app/features/thread/quotes-container";

type Props = {
  handle: string;
  rkey: string;
};

export function QuotesPage(props: Props) {
  return (
    <AppLayout>
      <QuotesContainer {...props} />
    </AppLayout>
  );
}
