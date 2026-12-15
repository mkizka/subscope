import type { Did } from "@atproto/did";

import type { ProfileDto } from "../../dto/profile-dto.js";

export interface IProfileQuery {
  findByDids: (dids: Did[]) => Promise<ProfileDto[]>;
  search: (params: {
    query: string;
    limit: number;
    offset?: number;
  }) => Promise<ProfileDto[]>;
  searchUnordered: (params: {
    query: string;
    limit: number;
    prefix: boolean;
  }) => Promise<ProfileDto[]>;
}
