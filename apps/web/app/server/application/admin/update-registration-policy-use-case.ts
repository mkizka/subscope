import type { RegistrationPolicyDto } from "@/app/server/application/dto/registration-policy";
import type { IAdminCommand } from "@/app/server/application/interfaces/admin-command";

export const updateRegistrationPolicyUseCaseFactory =
  ({ adminCommand }: { adminCommand: IAdminCommand }) =>
  (did: string, policy: Pick<RegistrationPolicyDto, "mode" | "maxMembers">) =>
    adminCommand.updateRegistrationPolicy(did, policy);
