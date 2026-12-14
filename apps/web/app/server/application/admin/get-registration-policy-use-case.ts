import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export const getRegistrationPolicyUseCaseFactory =
  ({ subscopeFetcher }: { subscopeFetcher: ISubscopeFetcher }) =>
  () =>
    subscopeFetcher.getRegistrationPolicy();
