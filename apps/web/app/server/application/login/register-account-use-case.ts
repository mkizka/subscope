import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

export const registerAccountUseCaseFactory = ({
  subscopeWriter,
}: {
  subscopeWriter: ISubscopeWriter;
}) => ({
  execute: (did: string, inviteCode?: string) =>
    subscopeWriter.subscribe(did, inviteCode),
});
