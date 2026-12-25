# テストデータの作り方

## @repo/test-utils のFactory(結合テスト)

実DBにデータを入れる。列の値は `props`、関連するデータは `vars` で指定する。

```typescript
import {
  accountFactory,
  postFactory,
  recordFactory,
  testSetup,
} from "@repo/test-utils";

const { ctx } = testSetup;

const account = await accountFactory(ctx.db)
  .props({ handle: () => "alice.test" })
  .create();
const post = await postFactory(ctx.db)
  .vars({
    record: () =>
      recordFactory(ctx.db, "app.bsky.feed.post")
        .vars({ account: () => account })
        .create(),
  })
  .create();
```

## @repo/common/test の値(単体・結合の両方)

DBを使わずに `fakeDid`・`fakeHandle`・`fakeCid`・`fakeAtUri` などの値を作る。具体的な値がテストに関係ないときに使う。

```typescript
import { fakeAtUri, fakeCid } from "@repo/common/test";

const uri = fakeAtUri({ collection: "app.bsky.feed.post" });
const cid = fakeCid();
```
