import type { IAdminFetcher } from "@/app/server/application/interfaces/admin-fetcher";

export const getInviteCodesUseCaseFactory =
  ({ adminFetcher }: { adminFetcher: IAdminFetcher }) =>
  (did: string, cursor?: string) =>
    adminFetcher.getInviteCodes(did, cursor);
