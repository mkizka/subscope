# テストデータの作り方

## seed(実DBを使う結合テスト)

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

## @repo/common/test の値(単体・結合の両方)

DBを使わずに `fakeDid`・`fakeHandle`・`fakeCid`・`fakeAtUri` などの値を作る。具体的な値がテストに関係ないときに使う。

```typescript
import { fakeAtUri, fakeCid } from "@repo/common/test";

const uri = fakeAtUri({ collection: "app.bsky.feed.post" });
const cid = fakeCid();
```
