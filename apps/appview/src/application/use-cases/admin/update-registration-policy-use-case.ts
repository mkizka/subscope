import type { ITransactionManager } from "@repo/common/interface";

import {
  type RegistrationMode,
  RegistrationPolicy,
} from "../../../domain/models/registration-policy.js";
import type { IRegistrationPolicyRepository } from "../../interfaces/registration-policy-repository.js";

export class UpdateRegistrationPolicyUseCase {
  constructor(
    private readonly transactionManager: ITransactionManager,
    private readonly registrationPolicyRepository: IRegistrationPolicyRepository,
  ) {}

  async execute(params: {
    mode: RegistrationMode;
    maxMembers?: number;
  }): Promise<void> {
    const policy = RegistrationPolicy.create(params);
    await this.transactionManager.transaction((ctx) =>
      this.registrationPolicyRepository.save({ policy, ctx }),
    );
  }
}
