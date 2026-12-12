import type { ISubscopeQuery } from "@/app/server/application/interfaces/subscope-query";

export interface IGetLoginStepUseCase {
  execute: (
    did: string | null,
  ) => Promise<"setup" | "login" | "inviteCode" | "register" | "member">;
}

export const getLoginStepUseCaseFactory = ({
  subscopeQuery,
}: {
  subscopeQuery: ISubscopeQuery;
}): IGetLoginStepUseCase => ({
  async execute(did) {
    if (!did) {
      return (await subscopeQuery.isInitialized()) ? "login" : "setup";
    }
    const isMember = await subscopeQuery.isMember(did);
    if (isMember) {
      return "member";
    }
    const { mode } = await subscopeQuery.getRegistrationPolicy();
    return mode === "inviteCode" ? "inviteCode" : "register";
  },
});
