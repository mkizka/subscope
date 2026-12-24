import { useEffect, useRef } from "react";

import { Button } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/dialog";

type Props = {
  onDiscard: () => void;
  onClose: () => void;
};

export function DiscardPostDialog({ onDiscard, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <Dialog
      ref={ref}
      title="投稿を破棄しますか？"
      onClose={onClose}
      actions={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={() => ref.current?.close()}
          >
            キャンセル
          </Button>
          <Button type="button" variant="danger" onClick={onDiscard}>
            破棄
          </Button>
        </>
      }
    >
      <p>書いた内容は残りません。</p>
    </Dialog>
  );
}
