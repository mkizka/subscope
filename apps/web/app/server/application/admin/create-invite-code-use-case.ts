import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const createInviteCodeUseCaseFactory =
  ({ adminWriter }: { adminWriter: IAdminWriter }) =>
  (did: string) =>
    adminWriter.createInviteCode(did);
