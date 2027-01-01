import type { RegisterResult } from "@/app/server/application/dto/register-result";

export interface ISubscopeWriter {
  subscribe: (did: string, inviteCode?: string) => Promise<RegisterResult>;
  unsubscribe: (did: string) => Promise<void>;
}
