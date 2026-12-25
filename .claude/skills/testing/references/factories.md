# Factoryの使い方

## seed（実DBを使う結合テスト）

新しく書く結合テストのデータは、`@repo/test-utils` の `seed` で作る。`xxxFactory` は `seed` に置き換えている途中なので、新しいテストでは使わない。

```typescript
import { seed } from "@repo/test-utils";

const alice = await seed.member("alice"); // メンバー。did:plc:alice、alice.test
const bob = await seed.account("bob"); // メンバーではないアカウント

await alice.follow(bob);
const post = await bob.post("本文");
const reply = await alice.reply(post, "返信"); // 起点は親から決まる
await alice.repost(post);
```

- 日時は「1日前」から始まり、レコードなどを作るたびに1秒進む。並び順は作った順で決まるので、特定の日時が要るときだけ `createdAt` を渡す
- いいね数などの集計は作られない。必要ならテストの中でテーブルに書く
- 制限に違反した投稿や壊れたレコードなど、特殊な状態はテストの中でテーブルに直接書く

足りないレコードは `packages/test-utils/src/seed/` に足す。

- レコード1種類につき1ファイルにし、上半分の `saveRecord` でレコードを作り、下半分でテーブルに入れる
- 列名をそのまま書き、自動変換の仕組みは作らない
- 引数は使うテストが出てきたものだけ足す
- `index.ts` の `withActions` に足し、`alice.like(post)` の形で呼べるようにする

## @repo/test-utils のFactory（データベース使用）

Repository層のテストで実DBを使用する場合に使用。

### accountFactory

```typescript
import { accountFactory } from "@repo/test-utils";

// 基本的な使い方
const account = await accountFactory(ctx.db).create();

// カスタマイズ
const account = await accountFactory(ctx.db)
  .vars({ handle: () => "custom.bsky.social" })
  .create();
```

### recordFactory

```typescript
import { recordFactory } from "@repo/test-utils";

// 基本的な投稿
const record = await recordFactory(ctx.db, "app.bsky.feed.post")
  .vars({
    account: () => account,
    text: () => "custom text",
  })
  .create();

// 複数レコードの作成
const records = await recordFactory(ctx.db, "app.bsky.feed.post").createList(5);
```

### profileFactory

```typescript
import { profileFactory } from "@repo/test-utils";

const profile = await profileFactory(ctx.db)
  .vars({
    account: () => account,
    displayName: () => "Test User",
  })
  .create();
```

## @repo/common/test のファクトリ関数（インメモリ）

Application/Domain層のテストでインメモリリポジトリを使用する場合。

### accountFactory（インメモリ版）

```typescript
// apps/worker/src/domain/account.factory.ts, apps/appview/src/domain/models/account.factory.ts
import { accountFactory } from "<各アプリのdomain>/account.factory.js";

const account = accountFactory({
  did: "did:plc:test123",
  handle: "test.bsky.social",
});
```

### recordFactory（インメモリ版）

```typescript
import { recordFactory } from "@repo/common/test";

const record = recordFactory({
  uri: `at://${account.did}/app.bsky.feed.post/postkey123`,
  json: {
    $type: "app.bsky.feed.post",
    text: "test post",
    createdAt: new Date().toISOString(),
  },
});
```

## fakeCid()

CIDが必要だが実際の値は重要でない場合に使用:

```typescript
import { fakeCid } from "@repo/common/test";

const record = recordFactory({
  uri: "at://did:plc:test/app.bsky.feed.post/abc",
  cid: fakeCid(),
  json: {/* ... */},
});
```

## 使い分けガイド

- **Repository層**: `@repo/test-utils` のFactory（実DB）
- **Application層**: `@repo/common/test` のファクトリ関数（インメモリ）
- **Domain層**: `@repo/common/test` のファクトリ関数（インメモリ）
