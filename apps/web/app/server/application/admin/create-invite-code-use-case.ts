import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const createInviteCodeUseCaseFactory = ({
  adminWriter,
}: {
  adminWriter: IAdminWriter;
}) => ({
  execute(did: string) {
    return adminWriter.createInviteCode(did);
  },
});
