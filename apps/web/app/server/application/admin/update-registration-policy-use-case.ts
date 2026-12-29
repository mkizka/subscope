import type { RegistrationPolicyDto } from "@/app/server/application/dto/registration-policy";
import type { IAdminWriter } from "@/app/server/application/interfaces/admin-writer";

export const updateRegistrationPolicyUseCaseFactory = ({
  adminWriter,
}: {
  adminWriter: IAdminWriter;
}) => ({
  execute(
    did: string,
    policy: Pick<RegistrationPolicyDto, "mode" | "maxMembers">,
  ) {
    return adminWriter.updateRegistrationPolicy(did, policy);
  },
});
