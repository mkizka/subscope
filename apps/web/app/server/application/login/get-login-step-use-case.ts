import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export interface IGetLoginStepUseCase {
  execute: (
    did: string | null,
  ) => Promise<"setup" | "login" | "inviteCode" | "register" | "member">;
}

export const getLoginStepUseCaseFactory = ({
  subscopeFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
}): IGetLoginStepUseCase => ({
  async execute(did) {
    if (!did) {
      return (await subscopeFetcher.isInitialized()) ? "login" : "setup";
    }
    const isMember = await subscopeFetcher.isMember(did);
    if (isMember) {
      return "member";
    }
    const { mode } = await subscopeFetcher.getRegistrationPolicy();
    return mode === "inviteCode" ? "inviteCode" : "register";
  },
});
