import type { RegistrationMode } from "../../../domain/models/registration-policy.js";

export interface IRegistrationPolicyQuery {
  find: () => Promise<{
    mode: RegistrationMode;
    maxMembers: number | null;
  } | null>;
}
