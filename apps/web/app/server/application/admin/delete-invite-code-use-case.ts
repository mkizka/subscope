import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const deleteInviteCodeUseCaseFactory =
  ({ adminWriter }: { adminWriter: IAdminWriter }) =>
  (did: string, code: string) =>
    adminWriter.deleteInviteCode(did, code);
