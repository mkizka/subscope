import type { TransactionContext } from "@repo/common/interface";
import { schema } from "@repo/db";

import type { IRegistrationPolicyRepository } from "../../application/interfaces/registration-policy-repository.js";
import { RegistrationPolicy } from "../../domain/models/registration-policy.js";

export class RegistrationPolicyRepository implements IRegistrationPolicyRepository {
  async find({ ctx }: { ctx: TransactionContext }) {
    await ctx.db
      .insert(schema.registrationPolicy)
      .values({})
      .onConflictDoNothing();
    const [row] = await ctx.db
      .select()
      .from(schema.registrationPolicy)
      .for("update");
    return RegistrationPolicy.create(row ?? { mode: "inviteCode" });
  }

  async save({
    policy,
    ctx,
  }: {
    policy: RegistrationPolicy;
    ctx: TransactionContext;
  }) {
    const values = { mode: policy.mode, maxMembers: policy.maxMembers };
    await ctx.db
      .insert(schema.registrationPolicy)
      .values(values)
      .onConflictDoUpdate({
        target: schema.registrationPolicy.id,
        set: values,
      });
  }
}
