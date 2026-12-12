import type { TransactionContext } from "@repo/common/interface";

import type { RegistrationPolicy } from "../../domain/models/registration-policy.js";

export interface IRegistrationPolicyRepository {
  find: (params: { ctx: TransactionContext }) => Promise<RegistrationPolicy>;
  save: (params: {
    policy: RegistrationPolicy;
    ctx: TransactionContext;
  }) => Promise<void>;
}
