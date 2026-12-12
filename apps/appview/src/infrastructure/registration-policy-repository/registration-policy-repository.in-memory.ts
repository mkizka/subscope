import type { IRegistrationPolicyRepository } from "../../application/interfaces/registration-policy-repository.js";
import { RegistrationPolicy } from "../../domain/models/registration-policy.js";

export class InMemoryRegistrationPolicyRepository implements IRegistrationPolicyRepository {
  private policy = RegistrationPolicy.create({ mode: "inviteCode" });

  clear(): void {
    this.policy = RegistrationPolicy.create({ mode: "inviteCode" });
  }

  find(): Promise<RegistrationPolicy> {
    return Promise.resolve(this.policy);
  }

  save({ policy }: { policy: RegistrationPolicy }): Promise<void> {
    this.policy = policy;
    return Promise.resolve();
  }
}
