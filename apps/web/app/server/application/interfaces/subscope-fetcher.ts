import type { FollowedAccountsDto } from "@/app/server/application/dto/followed-accounts-dto";
import type { MembersDto } from "@/app/server/application/dto/members-dto";
import type { RegistrationPolicyDto } from "@/app/server/application/dto/registration-policy";

export interface ISubscopeFetcher {
  isInitialized: () => Promise<boolean>;
  isMember: (did: string) => Promise<boolean>;
  getRegistrationPolicy: () => Promise<RegistrationPolicyDto>;
  findOperator: () => Promise<
    | { did: string; handle: string; displayName?: string; avatarUrl?: string }
    | undefined
  >;
  findMembers: (q?: string) => Promise<MembersDto>;
  findFollowedAccounts: (
    did: string,
    q?: string,
  ) => Promise<FollowedAccountsDto>;
}
