import type { IAdminFetcher } from "@/app/server/application/interfaces/admin-fetcher";

export const listServerMembersUseCaseFactory =
  ({ adminFetcher }: { adminFetcher: IAdminFetcher }) =>
  (did: string, cursor?: string) =>
    adminFetcher.listServerMembers(did, cursor);
