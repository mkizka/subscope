import type { LexRouter } from "@atproto/lex-server";
import getRegistrationPolicy from "@repo/client/me/subsco/server/getRegistrationPolicy";

import type { GetRegistrationPolicyUseCase } from "../../../../../application/use-cases/server/get-registration-policy-use-case.js";

export class GetRegistrationPolicy {
  constructor(
    private readonly getRegistrationPolicyUseCase: GetRegistrationPolicyUseCase,
  ) {}

  handle(router: LexRouter) {
    router.add(getRegistrationPolicy, async () => {
      const result = await this.getRegistrationPolicyUseCase.execute();
      return { body: result };
    });
  }
}
