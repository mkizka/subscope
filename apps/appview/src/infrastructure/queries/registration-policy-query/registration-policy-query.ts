import type { DatabaseClient } from "@repo/common/interface";
import { schema } from "@repo/db";

import type { IRegistrationPolicyQuery } from "../../../application/interfaces/queries/registration-policy-query.js";

export class RegistrationPolicyQuery implements IRegistrationPolicyQuery {
  constructor(private readonly db: DatabaseClient) {}

  async find() {
    const [row] = await this.db
      .select({
        mode: schema.registrationPolicy.mode,
        maxMembers: schema.registrationPolicy.maxMembers,
      })
      .from(schema.registrationPolicy);
    return row ?? null;
  }
}
