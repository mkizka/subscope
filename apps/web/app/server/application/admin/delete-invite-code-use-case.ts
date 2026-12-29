import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const deleteInviteCodeUseCaseFactory = ({
  adminWriter,
}: {
  adminWriter: IAdminWriter;
}) => ({
  execute(did: string, code: string) {
    return adminWriter.deleteInviteCode(did, code);
  },
});
