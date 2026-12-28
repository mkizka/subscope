import { CircleXIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { RegistrationPolicy } from "@/app/features/admin/registration-policy-form";

const levels = {
  info: { Icon: InfoIcon, box: "bg-surface-2", icon: "text-brand" },
  warning: {
    Icon: TriangleAlertIcon,
    box: "bg-warning-surface",
    icon: "text-warning",
  },
  danger: { Icon: CircleXIcon, box: "bg-danger/10", icon: "text-danger" },
};

function Notice({
  level,
  children,
}: {
  level: keyof typeof levels;
  children: ReactNode;
}) {
  const { Icon, box, icon } = levels[level];
  return (
    <div
      className={`
        flex gap-2 rounded-xl p-3 text-label
        ${box}
      `}
    >
      <Icon
        className={`
          size-5 shrink-0
          ${icon}
        `}
      />
      <p>{children}</p>
    </div>
  );
}

export function RegistrationNotice({ policy }: { policy: RegistrationPolicy }) {
  switch (policy.mode) {
    case "inviteCode":
      return (
        <Notice level="info">
          このサーバーは招待制です。初めてログインする場合は招待コードが必要です
        </Notice>
      );
    case "open":
      return null;
    case "memberLimit":
      return policy.availableSlots === 0 ? (
        <Notice level="danger">
          このサーバーは人数を制限しています。定員に達したため、新規登録は出来ません
        </Notice>
      ) : (
        <Notice level="warning">
          このサーバーは人数を制限しています。あと
          <strong>{policy.availableSlots}人</strong>まで登録できます
        </Notice>
      );
  }
}
