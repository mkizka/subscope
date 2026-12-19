import type { Did } from "@atproto/did";
import type { AtUri } from "@atproto/syntax";

import type { RepostDto } from "../../dto/repost-dto.js";

export interface IRepostQuery {
  findByUris: (uris: AtUri[]) => Promise<RepostDto[]>;

  findAccountReposts: (params: {
    accountDid: Did;
    subjectUris: AtUri[];
  }) => Promise<RepostDto[]>;

  findBySubject: (params: {
    subjectUri: string;
    limit: number;
    cursor?: Date;
  }) => Promise<RepostDto[]>;
}
