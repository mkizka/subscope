import { type ReactNode, useRef } from "react";

import { Button } from "@/app/components/ui/button";

type Props = {
  children: (open: () => void) => ReactNode;
};

export function AboutDialog({ children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      {children(() => ref.current?.showModal())}
      <dialog
        ref={ref}
        className="
          mx-auto mt-4 mb-auto w-lg max-w-[calc(100%-2rem)] rounded-xl
          bg-surface text-left text-ink
          backdrop:bg-black/40
          open:flex open:max-h-[85dvh] open:flex-col
          md:my-auto
        "
        aria-label="Subscopeとは"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="flex items-center justify-between border-b border-line p-4">
          <h2 className="text-heading">Subscopeとは</h2>
          <Button
            type="button"
            variant="secondary"
            onClick={() => ref.current?.close()}
          >
            閉じる
          </Button>
        </div>
        <div className="space-y-4 overflow-y-auto p-4 text-label">
          <p>
            SubscopeはBlueskyでフォローしている人だけを表示する分散SNS実装です。
          </p>
          <section className="space-y-1">
            <h3 className="font-bold">Blueskyとの違い</h3>
            <p>
              表示されるのは登録しているアカウントとそのフォロー先だけです。さらに登録アカウント以外のアカウントは表示されるデータが不完全なものになっています。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-bold">Subscopeの目的</h3>
            <p>
              Blueskyと連携するSNSを普通に作るとBluesky並みに大きなサーバーが必要です。Subscopeは保存するデータを絞ることでサーバー代をできるだけ抑えています。
            </p>
            <p>
              またBlueskyのシステムにはなるべく頼らない作りにしています
              <sup>
                <a
                  href="#about-note-1"
                  className="
                    text-brand
                    hover:underline
                  "
                >
                  [1]
                </a>
              </sup>
              。Blueskyを離れたくなったときに、現実的な範囲の費用で、誰でも自分のサーバーを持てることを目指しています。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-bold">保存ルール</h3>
            <p>
              以下の条件を満たすデータ(ポスト、フォロー、いいね等)のみ保存します
            </p>
            <dl className="divide-y divide-line rounded-xl border border-line">
              <div className="flex gap-2 px-3 py-2">
                <dt className="w-20 shrink-0 font-bold">メンバー</dt>
                <dd>
                  登録前も含む全データ
                  <sup>
                    <a
                      href="#about-note-2"
                      className="
                        text-brand
                        hover:underline
                      "
                    >
                      [2]
                    </a>
                  </sup>
                </dd>
              </div>
              <div className="flex gap-2 px-3 py-2">
                <dt className="w-20 shrink-0 font-bold">それ以外</dt>
                <dd>宛先がメンバーのデータ</dd>
              </div>
            </dl>
          </section>
          <ol className="border-t border-line pt-3 text-caption text-muted">
            <li id="about-note-1">
              1.
              今はリレー、plc.directory、モデレーションについてBlueskyのものを使っています。詳しい人なら自前のものに置き換えられるはずです。
            </li>
            <li id="about-note-2">
              2.
              容量の節約のために、いいねした投稿は登録の30日前まで遡って保存します。
            </li>
          </ol>
        </div>
      </dialog>
    </>
  );
}
