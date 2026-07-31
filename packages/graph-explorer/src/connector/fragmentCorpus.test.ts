import { createVertexId } from "@/core";

import { fragment as gremlin } from "./gremlin/fragments";
import { fragment as openCypher } from "./openCypher/fragments";
import { UnrepresentableValueError } from "./queryFragment";
import { fragment as sparql } from "./sparql/fragments";

/*
 * A single corpus of awkward inputs exercised against every fragment
 * constructor in all three languages, so the languages are held to one
 * standard. These tests assert invariants — a fragment carries its delimiters
 * and a string literal round-trips — rather than exact per-language text, which
 * the per-language fragment tests already pin.
 */

const AWKWARD_STRINGS = [
  "",
  " leading and trailing ",
  'has a " double quote',
  "has a ' single quote",
  "has a \\ backslash",
  "has a ` backtick",
  "has <angle> brackets",
  "has {curly} braces",
  "has a newline\nin it",
  "has a tab\tin it",
  "café — naïve — 日本語",
  '") DROP; //',
  "MATCH (n) DETACH DELETE n",
] as const;

/**
 * The characters the SPARQL IRIREF grammar forbids, kept as a deliberate,
 * independent copy of the list in `sparql/fragments.ts`. This test partitions
 * the corpus into representable vs unrepresentable IRIs from this copy, so it
 * acts as a change-detector: if the source list changes without this copy (or
 * vice versa) being updated to match, the partition and the constructor
 * disagree and these tests fail. Keep the two lists in sync.
 */
const FORBIDDEN_IRI_CHARS = new Set([
  "<",
  ">",
  '"',
  "{",
  "}",
  "|",
  "^",
  "`",
  "\\",
]);

function isAllowedIriChar(char: string): boolean {
  return char.codePointAt(0)! > 0x20 && !FORBIDDEN_IRI_CHARS.has(char);
}

function isRepresentableIri(value: string): boolean {
  for (const char of value) {
    if (!isAllowedIriChar(char)) {
      return false;
    }
  }
  return true;
}

/**
 * Decodes a Gremlin single-quoted string literal back to its value, so the
 * corpus can assert a round-trip. Gremlin fragments are single-quoted (see
 * gremlin/fragments.ts), which is not valid JSON, so we convert to the
 * equivalent double-quoted JSON literal — unescape `\'` to `'`, escape any bare
 * `"`, swap the delimiters — then `JSON.parse`.
 */
function parseGremlinLiteral(literal: string): string {
  const body = literal
    .slice(1, -1)
    .replaceAll("\\'", "'")
    .replaceAll('"', '\\"');
  return JSON.parse(`"${body}"`) as string;
}

describe("fragment corpus", () => {
  describe("string literals round-trip for every language", () => {
    // openCypher and SPARQL use double-quoted literals with the same escapes as
    // JSON, so parsing the fragment as JSON must return the original value.
    // Gremlin is single-quoted (Groovy interpolates `$` in double quotes), so it
    // round-trips through a Gremlin-literal decoder instead.
    it.each(AWKWARD_STRINGS)("gremlin.string(%j)", value => {
      expect(parseGremlinLiteral(gremlin.string(value))).toBe(value);
    });

    it.each(AWKWARD_STRINGS)("openCypher.string(%j)", value => {
      expect(JSON.parse(openCypher.string(value))).toBe(value);
    });

    it.each(AWKWARD_STRINGS)("sparql.string(%j)", value => {
      expect(JSON.parse(sparql.string(value))).toBe(value);
    });
  });

  describe("gremlin.identifier keeps a non-empty name inside single quotes", () => {
    it.each(AWKWARD_STRINGS.filter(v => v !== ""))("%j", value => {
      const result = gremlin.identifier(value);
      expect(result.startsWith("'")).toBe(true);
      expect(result.endsWith("'")).toBe(true);
      // The name round-trips as the body of a Gremlin single-quoted literal.
      expect(parseGremlinLiteral(result)).toBe(value);
    });

    it("reports an empty name", () => {
      expect(() => gremlin.identifier("")).toThrow(UnrepresentableValueError);
    });
  });

  describe("openCypher.identifier wraps a non-empty name in backticks", () => {
    it.each(AWKWARD_STRINGS.filter(v => v !== ""))("%j", value => {
      const result = openCypher.identifier(value);
      expect(result.startsWith("`")).toBe(true);
      expect(result.endsWith("`")).toBe(true);
      // An embedded backtick is doubled; undoubling recovers the name.
      const body = result.slice(1, -1);
      expect(body.replaceAll("``", "`")).toBe(value);
    });

    it("reports an empty name", () => {
      expect(() => openCypher.identifier("")).toThrow(
        UnrepresentableValueError,
      );
    });
  });

  describe("sparql.iri emits a bracketed reference or reports the value", () => {
    // Partition the corpus up front so each assertion is unconditional: a value
    // made only of allowed characters must bracket, one with any forbidden
    // character must be reported.
    const representable = AWKWARD_STRINGS.filter(isRepresentableIri);
    const unrepresentable = AWKWARD_STRINGS.filter(v => !isRepresentableIri(v));

    it.each(representable)("brackets %j", value => {
      expect(sparql.iri(value)).toBe(`<${value}>`);
    });

    it.each(unrepresentable)("reports %j", value => {
      expect(() => sparql.iri(value)).toThrow(UnrepresentableValueError);
    });

    it("accepts an ordinary IRI", () => {
      expect(sparql.iri(createVertexId("http://example.com/thing"))).toBe(
        "<http://example.com/thing>",
      );
    });
  });
});
