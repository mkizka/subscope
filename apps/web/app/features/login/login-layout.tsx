import { ChevronRightIcon } from "lucide-react";
import { type ReactNode, ViewTransition } from "react";

import { Periscope } from "@/app/components/ui/periscope";
import { AboutDialog } from "@/app/features/server/about-dialog";

type Props = {
  children: ReactNode;
  termsUrl?: string;
};

export function LoginLayout({ children, termsUrl }: Props) {
  return (
    <ViewTransition default="none" enter="page-enter" exit="page-exit">
      <main className="flex min-h-dvh items-center justify-center bg-frame p-4">
        <div
          className="
            flex w-full max-w-sm flex-col gap-6
            lg:max-w-none lg:flex-row lg:justify-center lg:gap-12
          "
        >
          <section
            className="
              flex flex-col items-center justify-center gap-4 text-center
              text-on-frame
              lg:w-sm lg:items-start lg:text-left
            "
          >
            <div className="flex items-center gap-2">
              <Periscope className="size-8 text-on-frame-muted" />
              <h1 className="text-title">Subscope</h1>
            </div>
            <h2 className="text-heading">
              Blueskyとつながる
              <br />
              省ストレージな分散SNS実装
            </h2>
            <AboutDialog>
              {(open) => (
                <button
                  type="button"
                  className="
                    flex items-center gap-1 text-label text-sky
                    hover:underline
                  "
                  onClick={open}
                >
                  くわしく
                  <ChevronRightIcon className="size-4" />
                </button>
              )}
            </AboutDialog>
          </section>
          <div
            className="
              flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-surface p-6
            "
          >
            {children}
            {termsUrl && (
              <a
                href={termsUrl}
                target="_blank"
                rel="noreferrer"
                className="
                  self-center text-label text-brand
                  hover:underline
                "
              >
                利用規約・プライバシーポリシー
              </a>
            )}
          </div>
        </div>
      </main>
    </ViewTransition>
  );
}
