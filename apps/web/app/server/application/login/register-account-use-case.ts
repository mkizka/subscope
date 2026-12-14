import type { RegisterResult } from "@/app/server/application/dto/register-result";
import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

export interface IRegisterAccountUseCase {
  execute: (did: string, inviteCode?: string) => Promise<RegisterResult>;
}

export const registerAccountUseCaseFactory = ({
  subscopeWriter,
}: {
  subscopeWriter: ISubscopeWriter;
}): IRegisterAccountUseCase => ({
  execute: (did, inviteCode) => subscopeWriter.subscribe(did, inviteCode),
});
