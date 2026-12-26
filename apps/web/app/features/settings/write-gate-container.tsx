import { type MouseEvent, type ReactNode, useRef } from "react";
import { useLocation, useNavigation } from "react-router";

import { useMe } from "@/app/features/navigation/side-nav-container";

import { WritePermissionDialog } from "./write-permission-dialog";

export function WriteGateContainer({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const me = useMe();
  const { pathname, search } = useLocation();
  const navigation = useNavigation();

  const askPermission = (e: MouseEvent) => {
    if (me?.canWrite !== false) return;
    if (!(e.target instanceof Element && e.target.closest("[data-write]"))) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    ref.current?.showModal();
  };

  return (
    <div className="contents" onClickCapture={askPermission}>
      {children}
      <WritePermissionDialog
        ref={ref}
        returnTo={pathname + search}
        loading={navigation.formAction === "/oauth/grant"}
      />
    </div>
  );
}
