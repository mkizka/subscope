import type { ISubscopeFetcher } from "@/app/server/application/interfaces/subscope-fetcher";

export const getLoginStepUseCaseFactory = ({
  subscopeFetcher,
}: {
  subscopeFetcher: ISubscopeFetcher;
}) => ({
  async execute(
    did: string | null,
  ): Promise<"setup" | "login" | "inviteCode" | "confirm" | "full" | "member"> {
    if (!did) {
      return (await subscopeFetcher.isInitialized()) ? "login" : "setup";
    }
    const isMember = await subscopeFetcher.isMember(did);
    if (isMember) {
      return "member";
    }
    const { mode, availableSlots } =
      await subscopeFetcher.getRegistrationPolicy();
    if (mode === "inviteCode") return "inviteCode";
    return availableSlots === 0 ? "full" : "confirm";
  },
});
