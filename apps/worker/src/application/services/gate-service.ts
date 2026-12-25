import type { TransactionContext } from "@repo/common/interface";

import type { Origin } from "../../domain/origin.js";
import type { Post } from "../../domain/post.js";
import { gatePolicy } from "../../domain/services/gate-policy.js";
import type { IGateQuery } from "../interfaces/queries/gate-query.js";

type Params = { ctx: TransactionContext; origin: Origin; post: Post };

export class GateService {
  constructor(private readonly gateQuery: IGateQuery) {}

  async markViolations(params: Params) {
    const { post } = params;
    const violatesEmbeddingRules = await this.violatesEmbeddingRules(params);
    if (violatesEmbeddingRules) {
      post.markEmbeddingRulesViolated();
    }
    const violatesThreadgate = await this.violatesThreadgate(params);
    if (violatesThreadgate) {
      post.markThreadgateViolated();
    }
  }

  private async violatesEmbeddingRules({ ctx, origin, post }: Params) {
    const quotedUri = gatePolicy.postgateSubject({ origin, post });
    const postgate =
      quotedUri && (await this.gateQuery.findPostgate(ctx, quotedUri));
    return !!postgate?.disablesEmbedding;
  }

  private async violatesThreadgate({ ctx, origin, post }: Params) {
    const rootUri = gatePolicy.threadgateSubject({ origin, post });
    const threadgate =
      rootUri && (await this.gateQuery.findThreadgate(ctx, rootUri));
    if (!threadgate) {
      return false;
    }
    const ownerDid = rootUri.hostname;
    const replierDid = post.accountDid;
    return gatePolicy.violatesThreadgate({
      reply: post,
      threadgate,
      rootPost: await this.gateQuery.findPost(ctx, rootUri),
      ownerFollowsReplier: await this.gateQuery.follows(ctx, {
        accountDid: ownerDid,
        subjectDid: replierDid,
      }),
      replierFollowsOwner: await this.gateQuery.follows(ctx, {
        accountDid: replierDid,
        subjectDid: ownerDid,
      }),
      replierIsListed: await this.gateQuery.isListed(ctx, {
        listUris: threadgate.allowedListUris,
        subjectDid: replierDid,
      }),
    });
  }
}
