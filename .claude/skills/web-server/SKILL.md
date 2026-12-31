---
name: web-server
description: "apps/webのサーバー側処理(loader/action、middleware、OAuth、DI)を実装・変更するときに使用する。「webに画面を追加」「loader/actionを実装」「webのAPIルートを追加」「webのフォームを作る」などのタスクで発動する。"
---

# apps/web のサーバー構成

routes の loader/action はできるだけ薄くし、処理は `apps/web/app/server` 以下にオニオンアーキテクチャで置く。

## 層

| 層             | 場所                                | 置くもの                                                                                      |
| -------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- |
| application    | `app/server/application/{関心}/`    | 画面1つ・操作1つごとのユースケース                                                            |
| infrastructure | `app/server/infrastructure/{関心}/` | OAuth、Cookie、DB、ジョブキュー、PDSへのXRPC呼び出しなど外部とのやりとり                      |
| presentation   | `app/routes/`, `app/middlewares/`   | 入力の検証、ユースケースの呼び出し、`data`/`redirect`での応答。React Routerの制約でここに置く |
| DI             | `app/server/di.ts`                  | 依存の組み立て                                                                                |
| 環境変数       | `app/server/env.ts`                 |                                                                                               |

- 依存の向きは presentation → application ← infrastructure とする。infrastructure の interface は `app/server/application/interfaces/` に置き、application は interface だけを import する
- web は状態を持たない BFF なので、ドメインモデルとリポジトリは置かない。PDS・appview とのやりとりは次の2種類に分ける
  - 読み込みは `{関心}-fetcher.ts` の `I{関心}Fetcher` にし、server で定義した DTO を返す。`app/features` の型は使わない
  - 書き込み(レコードの作成・削除、procedure の呼び出し)は `{関心}-writer.ts` の `I{関心}Writer` にする
- routes はユースケースだけを呼ぶ。Fetcher などを1回呼ぶだけでもユースケースを置く
- ユースケースは PDS のクライアント(`@atproto/lex` の `Client`)を受け取らず、DID などの値だけを受け取る。クライアントの組み立てと XRPC の呼び出しは infrastructure で行い(`di.oauthClient.restore(did)`)、外部の値は infrastructure で画面が使う形に変換して返す
- ログイン中ユーザーの DID はミドルウェアが `didContext` に入れるので、routes は `context.get(didContext)` で取り出してユースケースに渡す

## 書き方

クラスは使わず、依存をオブジェクトで受け取って interface を返すファクトリ関数で書く。

```ts
// app/server/application/interfaces/timeline-fetcher.ts
export interface ITimelineFetcher {
  findPosts: (did: string, cursor?: string) => Promise<TimelinePostDto[]>;
}

// app/server/infrastructure/timeline/timeline-fetcher.ts
export const timelineFetcherFactory = ({
  oauthClient,
}: {
  oauthClient: IOAuthClient;
}): ITimelineFetcher => ({
  async findPosts(did, cursor) { ... },
});
```

- 名前は `{名前}Factory`、戻り値の interface は `I{名前}` とする。interface のファイル名は実装と同じにする
- ユースケースは差し替えないので interface を作らず、引数の型は `execute` に書く
- 環境変数は `di.ts` で `.value("env", env)` の1つのvalueとして載せ、factoryは `{ env }: { env: Pick<Env, "XXX"> }` で必要なキーだけ受け取る
- ライブラリのクラスは関数内に閉じ込め、interface に出さない(例: `oauthClientFactory` は `NodeOAuthClient` を内部に持つ)

## DI

- `app/server/di.ts` で `createRegistry()` に `.service("名前", ["依存"], 〇〇Factory)` と並べ、`resolve()` した結果を `di` として export する
- routes・middlewares からは `di.〇〇` で使う

## routes(presentation)

- メンバーだけが使う画面は、ファイル名を `_member.` で始める。未ログインの人は `_member.tsx` がログイン画面へ送る
- メンバーだけが使うAPIは `memberRequiredMiddleware`、管理者だけのものは `adminRequiredMiddleware` を `middleware` に並べる。未ログインなら、パスが `/api/` か `/admin/api/` で始まるAPIは401を返し、`fetchJson` がログイン画面へ移す
- メンバーの画面にはloaderを書かない。書くと戻るときにサーバーの応答を待つ。データはwebのAPIからTanStack Queryで取る
- フォームの入力は必ず conform-to(`parseWithZod`)で検証する。スキーマはフォームのコンポーネント(`features/**/*-container.tsx`)と共有する
- `app/server` は loader/action/middleware からだけ参照する。コンポーネントから参照するとクライアントバンドルにサーバーの処理が入る
