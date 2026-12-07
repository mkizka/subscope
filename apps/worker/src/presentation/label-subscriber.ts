import { xrpcSubscribe } from "@atproto/lex";
import * as subscribeLabels from "@repo/client/com/atproto/label/subscribeLabels";
import type { IMetricReporter } from "@repo/common/interface";

import type { ICursorStore } from "../application/interfaces/external/cursor-store.js";
import type { IndexLabelUseCase } from "../application/use-cases/label/index-label-use-case.js";
import type { Env } from "../shared/env.js";

export class LabelSubscriber {
  constructor(
    private readonly deps: {
      metricReporter: IMetricReporter;
      indexLabelUseCase: IndexLabelUseCase;
      cursorStore: ICursorStore;
      env: Pick<Env, "MODERATION_URL">;
    },
  ) {}

  async start() {
    const subscription = xrpcSubscribe(
      this.deps.env.MODERATION_URL,
      subscribeLabels,
      {
        params: async () => {
          const cursor = await this.deps.cursorStore.getCursor(
            this.deps.env.MODERATION_URL,
          );
          return cursor === undefined ? {} : { cursor };
        },
        onMessageError: () => {},
      },
    );
    for await (const message of subscription) {
      if (subscribeLabels.labels.$isTypeOf(message)) {
        this.deps.metricReporter.increment("worker_events_label_total");
        for (const label of message.labels) {
          await this.deps.indexLabelUseCase.execute(label);
        }
        await this.deps.cursorStore.setCursor(
          this.deps.env.MODERATION_URL,
          message.seq,
        );
      }
    }
  }
}
