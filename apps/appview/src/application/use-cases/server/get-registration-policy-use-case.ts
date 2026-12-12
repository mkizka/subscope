import type { $OutputBody } from "@repo/client/me/subsco/server/getRegistrationPolicy";

import { RegistrationPolicy } from "../../../domain/models/registration-policy.js";
import type { IRegistrationPolicyQuery } from "../../interfaces/queries/registration-policy-query.js";
import type { IRegistrationQuery } from "../../interfaces/queries/registration-query.js";

export class GetRegistrationPolicyUseCase {
  constructor(
    private readonly deps: {
      registrationPolicyQuery: IRegistrationPolicyQuery;
      registrationQuery: IRegistrationQuery;
    },
  ) {}

  async execute(): Promise<$OutputBody> {
    const policy = RegistrationPolicy.create(
      (await this.deps.registrationPolicyQuery.find()) ?? {
        mode: "inviteCode",
      },
    );
    const availableSlots = policy.availableSlots(
      await this.deps.registrationQuery.count(),
    );
    return {
      mode: policy.mode,
      ...(policy.maxMembers !== null && { maxMembers: policy.maxMembers }),
      ...(availableSlots !== null && { availableSlots }),
    };
  }
}
