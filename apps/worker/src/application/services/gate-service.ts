import type { TransactionContext } from "@repo/common/interface";

import type { Origin } from "../../domain/origin.js";
import type { Post } from "../../domain/post.js";
import type { GatePolicy } from "../../domain/services/gate-policy.js";
import type { IGateQuery } from "../interfaces/queries/gate-query.js";

type Params = { ctx: TransactionContext; origin: Origin; post: Post };

export class GateService {
  constructor(
    private readonly deps: { gateQuery: IGateQuery; gatePolicy: GatePolicy },
  ) {}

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
    const quotedUri = this.deps.gatePolicy.postgateSubject({ origin, post });
    const postgate =
      quotedUri && (await this.deps.gateQuery.findPostgate(ctx, quotedUri));
    return !!postgate?.disablesEmbedding;
  }

  private async violatesThreadgate({ ctx, origin, post }: Params) {
    const { gateQuery, gatePolicy } = this.deps;
    const rootUri = gatePolicy.threadgateSubject({ origin, post });
    const threadgate =
      rootUri && (await gateQuery.findThreadgate(ctx, rootUri));
    if (!threadgate) {
      return false;
    }
    const ownerDid = rootUri.hostname;
    const replierDid = post.accountDid;
    return gatePolicy.violatesThreadgate({
      reply: post,
      threadgate,
      rootPost: await gateQuery.findPost(ctx, rootUri),
      ownerFollowsReplier: await gateQuery.follows(ctx, {
        accountDid: ownerDid,
        subjectDid: replierDid,
      }),
      replierFollowsOwner: await gateQuery.follows(ctx, {
        accountDid: replierDid,
        subjectDid: ownerDid,
      }),
      replierIsListed: await gateQuery.isListed(ctx, {
        listUris: threadgate.allowedListUris,
        subjectDid: replierDid,
      }),
    });
  }
}
