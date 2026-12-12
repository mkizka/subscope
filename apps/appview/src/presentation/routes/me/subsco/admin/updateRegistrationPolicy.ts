import { type LexRouter, LexServerError } from "@atproto/lex-server";
import updateRegistrationPolicy from "@repo/client/me/subsco/admin/updateRegistrationPolicy";

import type { UpdateRegistrationPolicyUseCase } from "../../../../../application/use-cases/admin/update-registration-policy-use-case.js";
import { MaxMembersRequiredError } from "../../../../../domain/models/registration-policy.js";
import type { AdminMiddleware } from "../../../../../presentation/middleware/admin-middleware.js";

export class UpdateRegistrationPolicy {
  constructor(
    private updateRegistrationPolicyUseCase: UpdateRegistrationPolicyUseCase,
    private adminMiddleware: AdminMiddleware,
  ) {}

  handle(router: LexRouter) {
    router.add(updateRegistrationPolicy, {
      auth: (ctx) => this.adminMiddleware.requireAdmin(ctx),
      handler: async ({ input }) => {
        try {
          await this.updateRegistrationPolicyUseCase.execute(input.body);
          return {};
        } catch (error) {
          if (error instanceof MaxMembersRequiredError) {
            throw new LexServerError(400, {
              error: error.name,
              message: error.message,
            });
          }
          throw error;
        }
      },
    });
  }
}
