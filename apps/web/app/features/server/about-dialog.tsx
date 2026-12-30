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
          m-auto w-lg max-w-[calc(100%-2rem)] pop-in rounded-3xl bg-surface
          text-left text-ink
          backdrop:bg-black/40
          open:flex open:max-h-[85dvh] open:flex-col
        "
        aria-label="Subscopeとは"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div
          className="
            flex items-center justify-between border-b border-line px-6 py-4
          "
        >
          <h2 className="text-heading">Subscopeとは</h2>
          <Button
            type="button"
            variant="secondary"
            onClick={() => ref.current?.close()}
          >
            閉じる
          </Button>
        </div>
        <div className="space-y-4 overflow-y-auto p-6 text-label">
          <p>
            Subscopeは、最小限のデータでBlueskyと連携する実験的な分散SNS実装です。
          </p>
          <section className="space-y-1">
            <h3 className="font-bold">Blueskyとの違い</h3>
            <p>
              Subscopeでは、フォロー中のタイムラインをBlueskyとほぼ同じように見ることができます。ただしいいね数やリポスト数がBlueskyより少なく表示されるなど、異なる結果が表示されることがあります。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-bold">なぜそのような違いがあるのか</h3>
            <p>
              Blueskyと連携する分散SNSを作るには、通常はBlueskyの全データのコピーを受け取ることができるほど大規模なサーバーが必要です。Subscopeではサーバー費用を抑えるために以下の保存ルールを設けています。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-bold">保存ルール</h3>
            <p>
              以下の条件を満たすデータ(ポスト、フォロー、いいね等)を保存します。
            </p>
            <dl className="divide-y divide-line rounded-xl border border-line">
              <div className="flex gap-2 px-3 py-2">
                <dt className="w-20 shrink-0 font-bold">メンバー</dt>
                <dd>
                  登録前も含む全データ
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
                </dd>
              </div>
              <div className="flex gap-2 px-3 py-2">
                <dt className="w-20 shrink-0 font-bold">それ以外</dt>
                <dd>宛先がメンバーのデータ</dd>
              </div>
            </dl>
          </section>
          <section className="space-y-1">
            <h3 className="font-bold">Subscopeの目的</h3>
            <p>
              SubscopeはBlueskyのシステムになるべく頼らない作りにしています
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
              。Blueskyを離れたくなったときに、現実的な範囲の費用で、誰でも自分のサーバーを持てることを目指して開発しています。
            </p>
          </section>
          <ol className="border-t border-line pt-3 text-caption text-muted">
            <li id="about-note-1">
              1.
              容量の節約のため、いいねしたポストは登録の30日前までのみ遡って保存します。
            </li>
            <li id="about-note-2">
              2.
              今はリレー、plc.directory、モデレーションでBlueskyのものを使っています。詳しい人なら自前のものに置き換えられるはずです。動画の配信もBlueskyのものを使っています。
            </li>
          </ol>
        </div>
      </dialog>
    </>
  );
}
