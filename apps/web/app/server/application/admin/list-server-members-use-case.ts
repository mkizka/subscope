import type { IAdminFetcher } from "@/app/server/application/interfaces/admin-fetcher";

export const listServerMembersUseCaseFactory = ({
  adminFetcher,
}: {
  adminFetcher: IAdminFetcher;
}) => ({
  execute(did: string, cursor?: string) {
    return adminFetcher.listServerMembers(did, cursor);
  },
});
