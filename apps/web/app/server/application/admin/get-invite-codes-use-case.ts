import type { IAdminFetcher } from "@/app/server/application/interfaces/admin-fetcher";

export const getInviteCodesUseCaseFactory = ({
  adminFetcher,
}: {
  adminFetcher: IAdminFetcher;
}) => ({
  execute(did: string, cursor?: string) {
    return adminFetcher.getInviteCodes(did, cursor);
  },
});
