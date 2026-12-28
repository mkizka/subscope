import { asHandle } from "@repo/common/domain";
import { describe, expect, test } from "vitest";

import { accountFactory } from "./account.factory.js";

describe("Account", () => {
  describe("update", () => {
    const alice = asHandle("alice.test");
    const renamed = asHandle("renamed.test");

    test.each([
      {
        name: "ハンドルがないアカウントにハンドルを渡した場合、ハンドルを変えてtrueを返す",
        current: null,
        params: { handle: alice },
        expected: { changed: true, handle: alice, status: "active" },
      },
      {
        name: "違うハンドルを渡した場合、ハンドルを変えてtrueを返す",
        current: alice,
        params: { handle: renamed },
        expected: { changed: true, handle: renamed, status: "active" },
      },
      {
        name: "同じハンドルを渡した場合、falseを返す",
        current: alice,
        params: { handle: alice },
        expected: { changed: false, handle: alice, status: "active" },
      },
      {
        name: "大文字・小文字だけが違うハンドルを渡した場合、ハンドルを変えずにfalseを返す",
        current: alice,
        params: { handle: "Alice.Test" as const },
        expected: { changed: false, handle: alice, status: "active" },
      },
      {
        name: "ハンドルがないアカウントに何も渡さない場合、ハンドルなしのままfalseを返す",
        current: null,
        params: {},
        expected: { changed: false, handle: null, status: "active" },
      },
      {
        name: "ハンドルがあるアカウントに何も渡さない場合、ハンドルを変えずにfalseを返す",
        current: alice,
        params: {},
        expected: { changed: false, handle: alice, status: "active" },
      },
      {
        name: "違う状態だけを渡した場合、ハンドルを変えずに状態を変えてtrueを返す",
        current: alice,
        params: { status: "takendown" as const },
        expected: { changed: true, handle: alice, status: "takendown" },
      },
      {
        name: "同じ状態を渡した場合、falseを返す",
        current: alice,
        params: { status: "active" as const },
        expected: { changed: false, handle: alice, status: "active" },
      },
    ])("$name", ({ current, params, expected }) => {
      // arrange
      const account = accountFactory({ handle: current });

      // act
      const changed = account.update(params);

      // assert
      expect({
        changed,
        handle: account.handle,
        status: account.status,
      }).toEqual(expected);
    });
  });
});
