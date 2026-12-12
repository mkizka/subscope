import type { ISubscopeQuery } from "@/app/server/application/interfaces/subscope-query";

export const getRegistrationPolicyUseCaseFactory =
  ({ subscopeQuery }: { subscopeQuery: ISubscopeQuery }) =>
  () =>
    subscopeQuery.getRegistrationPolicy();
