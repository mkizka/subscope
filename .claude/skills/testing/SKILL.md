---
name: testing
description: テストコードを書く・修正する前に必ず参照する。テスト作成・修正・レビュー・リファクタリング時に使用。
---

## テストケース名の規則

日本語で「(条件)場合、(期待値)」形式で記述する。

**良い例**:

- "投稿が見つからない場合はnotFoundPostを返す"
- "フォローしているユーザーが投稿している場合、そのユーザーの投稿を返す"
- "メンバーの投稿は保存すべき"

**悪い例**:

- "正しいデータを返す"
- "エラーハンドリング"

## Arrange-Act-Assertパターン

全てのテストケースは以下の構造で記述する:

```typescript
test("(条件)場合、(期待値)", async () => {
  // arrange
  // テストデータの準備
  // act
  // テスト対象の実行
  // assert
  // 結果の検証
});
```

**act & assertを同じ行で書く場合**:

```typescript
test("handleが解決できない場合、HandleResolutionErrorをスローする", async () => {
  // arrange
  const handle = asHandle("notfound.example");

  // act & assert
  await expect(handleResolver.resolve(handle)).rejects.toThrow(
    HandleResolutionError,
  );
});
```

## 層ごとのテスト(appview・worker)

| 層                                 | テスト                                                                                            | DB       | 外部サービス・ジョブキュー |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| domain                             | 単体テスト。判定と計算の条件の組み合わせを網羅する                                                | 使わない | 使わない                   |
| application                        | 単独では書かない。presentationの結合テストで確かめる                                              | -        | -                          |
| infrastructure(リポジトリ・クエリ) | 原則書かない。結合テストからは作りにくい条件があるSQLだけ書く                                     | 実DB     | 使わない                   |
| infrastructure(外部との通信)       | 送る内容、応答の読み取り、失敗したときの動きを確かめる                                            | 使わない | 手元に立てた偽のサーバー   |
| presentation                       | 結合テスト。appviewはXRPC、workerはレコードの受信とジョブの入口から呼び、応答と保存結果を確かめる | 実DB     | インメモリの偽物           |

- リポジトリとクエリのインメモリ実装は作らない
- domainの判定は、applicationが読んだ値を受け取って行う。domainからDBを読まない
- 結合テストは代表的な流れと主な失敗に絞り、条件の組み合わせはdomainの単体テストに書く

## 詳細なガイド

- アサーション: [references/assertions.md](references/assertions.md)
- テストデータの作り方(`seed`): [references/factories.md](references/factories.md)

## コメントとコードスタイル

- テストケースにはarrange-act-assertパターンに基づいたコメントを必ず書く
- プロダクションコードにはコメントを追加しない
- プロダクションコードに既に存在するコメントは削除しない
