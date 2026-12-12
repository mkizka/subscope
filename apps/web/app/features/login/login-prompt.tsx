import { type ReactNode, useRef } from "react";
import { Link } from "react-router";

import { Button, buttonClass } from "@/app/components/ui/button";
import { Dialog } from "@/app/components/ui/dialog";

const LOGIN_REQUIRED = 'a[href^="/"], [data-login-required]';

export function LoginPrompt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div
        onClickCapture={(e) => {
          if (!(e.target instanceof Element)) return;
          if (!e.target.closest(LOGIN_REQUIRED)) return;
          e.preventDefault();
          e.stopPropagation();
          ref.current?.showModal();
        }}
      >
        {children}
      </div>
      <Dialog
        ref={ref}
        title="ログインが必要です"
        actions={
          <>
            <Button variant="secondary" onClick={() => ref.current?.close()}>
              閉じる
            </Button>
            <Link to="/login" className={buttonClass()}>
              ログイン
            </Link>
          </>
        }
      >
        <p className="text-label">
          投稿を開いたり、いいねや返信をしたりするには、ログインしてください
        </p>
      </Dialog>
    </>
  );
}
