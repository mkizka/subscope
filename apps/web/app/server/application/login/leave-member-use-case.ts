import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

import type { clearMemberDataFactory } from "./clear-member-data";

export const leaveMemberUseCaseFactory =
  ({
    subscopeWriter,
    clearMemberData,
  }: {
    subscopeWriter: ISubscopeWriter;
    clearMemberData: ReturnType<typeof clearMemberDataFactory>;
  }) =>
  async (did: string) => {
    await subscopeWriter.unsubscribe(did);
    await clearMemberData(did);
  };
