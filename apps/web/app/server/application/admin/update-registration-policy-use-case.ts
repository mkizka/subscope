import type { RegistrationPolicyDto } from "@/app/server/application/dto/registration-policy";
import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const updateRegistrationPolicyUseCaseFactory =
  ({ adminWriter }: { adminWriter: IAdminWriter }) =>
  (did: string, policy: Pick<RegistrationPolicyDto, "mode" | "maxMembers">) =>
    adminWriter.updateRegistrationPolicy(did, policy);
