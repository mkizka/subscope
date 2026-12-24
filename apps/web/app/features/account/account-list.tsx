import { ShieldIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { Avatar } from "@/app/components/ui/avatar";
import { Badge } from "@/app/components/ui/badge";
import type { BackfillStatus } from "@/app/lib/backfill-status";
import { hasSensitiveLabel } from "@/app/lib/sensitive-labels";

import { BackfillStatusBadge } from "./backfill-status-badge";

export type Account = {
  did: string;
  handle: string;
  displayName?: string;
  avatarUrl?: string;
  labels?: string[];
  description?: string;
  memberFollowersCount?: number;
  isAdmin?: boolean;
  backfillStatus?: BackfillStatus;
};

type Props<T extends Account> = {
  accounts: T[];
  renderAction?: (account: T) => ReactNode;
};

export function AccountList<T extends Account>({
  accounts,
  renderAction,
}: Props<T>) {
  return (
    <ul>
      {accounts.map((account) => {
        const profileId =
          account.handle === "handle.invalid" ? account.did : account.handle;
        return (
          <li
            key={account.did}
            className="
              flex flex-wrap items-center border-b border-line pr-2
              hover:bg-surface-2
            "
          >
            <Link
              to={`/${profileId}`}
              className="
                flex min-w-0 flex-1 items-center gap-3 px-4 py-3
                lg:px-6
              "
            >
              <Avatar
                src={
                  hasSensitiveLabel(account.labels)
                    ? undefined
                    : account.avatarUrl
                }
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-bold">
                  {account.displayName || profileId}
                </p>
                {account.displayName && account.handle !== "handle.invalid" && (
                  <p className="truncate text-label text-muted">@{profileId}</p>
                )}
                {account.description && (
                  <p className="truncate text-label">{account.description}</p>
                )}
              </div>
            </Link>
            {renderAction?.(account)}
            <div
              className="
                -mt-2 flex w-full flex-wrap gap-1 pb-3 pl-17
                empty:hidden
                lg:pl-19
              "
            >
              {account.isAdmin && (
                <Badge>
                  <ShieldIcon className="mr-1 size-3" />
                  運営者
                </Badge>
              )}
              {account.backfillStatus && (
                <BackfillStatusBadge status={account.backfillStatus} />
              )}
              {account.memberFollowersCount !== undefined && (
                <Link to={`/${profileId}/followers?filter=member`}>
                  <Badge>{account.memberFollowersCount}人からフォロー</Badge>
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
