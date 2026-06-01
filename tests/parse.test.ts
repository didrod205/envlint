import { describe, it, expect } from "vitest";
import { parseEnv, parseValue, isValidKey } from "../src/parse.js";

describe("parseEnv", () => {
  it("parses simple assignments", () => {
    const { entries } = parseEnv("FOO=bar\nBAZ=qux\n");
    expect(entries.map((e) => [e.key, e.value])).toEqual([
      ["FOO", "bar"],
      ["BAZ", "qux"],
    ]);
  });

  it("ignores blanks and full-line comments", () => {
    const { entries } = parseEnv("# comment\n\nFOO=bar\n   # indented\n");
    expect(entries).toHaveLength(1);
    expect(entries[0]!.key).toBe("FOO");
  });

  it("handles `export` prefix", () => {
    expect(parseEnv("export FOO=bar").entries[0]).toMatchObject({ key: "FOO", value: "bar" });
  });

  it("tracks line numbers and duplicates", () => {
    const { entries, duplicates } = parseEnv("A=1\nB=2\nA=3\n");
    expect(entries[2]!.line).toBe(3);
    expect(duplicates.get("A")).toEqual([1, 3]);
    expect(duplicates.has("B")).toBe(false);
  });
});

describe("parseValue", () => {
  it("strips double and single quotes", () => {
    expect(parseValue('"hello world"')).toEqual({ value: "hello world", quote: '"' });
    expect(parseValue("'hi'")).toEqual({ value: "hi", quote: "'" });
  });

  it("handles escaped quotes in double-quoted values", () => {
    expect(parseValue('"a\\"b"').value).toBe('a"b');
  });

  it("strips trailing comments from unquoted values only", () => {
    expect(parseValue("bar # a comment").value).toBe("bar");
    expect(parseValue('"bar # not a comment"').value).toBe("bar # not a comment");
  });

  it("keeps `#` that is part of an unquoted value", () => {
    expect(parseValue("ab#cd").value).toBe("ab#cd");
  });
});

describe("isValidKey", () => {
  it("accepts UPPER_SNAKE and rejects junk", () => {
    expect(isValidKey("FOO_BAR")).toBe(true);
    expect(isValidKey("_x1")).toBe(true);
    expect(isValidKey("1FOO")).toBe(false);
    expect(isValidKey("FOO-BAR")).toBe(false);
    expect(isValidKey("has space")).toBe(false);
  });
});
