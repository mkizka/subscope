import { Button } from "@/app/components/ui/button";

export function FollowingEmpty({ onShowLocal }: { onShowLocal: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-8 text-center">
      <p className="text-label text-muted">
        フォロー中の人の投稿は、このサーバーに参加した後のものから表示されます
      </p>
      <Button variant="secondary" onClick={onShowLocal}>
        ローカルを見る
      </Button>
    </div>
  );
}
