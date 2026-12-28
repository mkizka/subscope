import { describe, expect, test } from "vitest";

import { asHandle, isHandle } from "./handle.js";

describe("isHandle", () => {
  test("ハンドルの形式の場合、trueを返す", () => {
    // act & assert
    expect(isHandle("alice.test")).toBe(true);
  });

  test("did:webの場合、falseを返す", () => {
    // act & assert
    expect(isHandle("did:web:example.com")).toBe(false);
  });
});

describe("asHandle", () => {
  test("ハンドルの形式の場合、そのまま返す", () => {
    // act & assert
    expect(asHandle("alice.test")).toBe("alice.test");
  });

  test("大文字を含む場合、小文字にそろえて返す", () => {
    // act & assert
    expect(asHandle("Alice.Test")).toBe("alice.test");
  });

  test("ハンドルの形式でない場合、handle.invalidを返す", () => {
    // act & assert
    expect(asHandle("foo_bar.test")).toBe("handle.invalid");
  });
});
