import { type EdgeId, getRawId, type VertexId } from "@/core";

import {
  type QueryFragment,
  toQueryFragment,
  UnrepresentableValueError,
} from "../queryFragment";

/*
 * Constructs Query Fragments for openCypher. A fragment is safe to interpolate
 * without the template adding delimiters of its own.
 *
 * These constructors are intentionally per-language rather than shared, even
 * where two languages currently coincide: the delimiters, escaping, and ID
 * rules diverge (openCypher delimits identifiers with backticks, SPARQL has
 * IRIs and no identifiers, Gremlin suffixes numeric IDs with L).
 *
 * Exported as a single object so call sites always read `fragment.string(…)`,
 * `fragment.identifier(…)`, etc. The qualifier keeps the invariant visible: the
 * returned text already carries its delimiters, so the template must not add
 * its own.
 */

/**
 * Escapes a value for an openCypher double-quoted string literal.
 * `JSON.stringify` produces a double-quoted literal whose escapes — `\"`, `\\`,
 * and `\uXXXX` for control characters — are all valid Cypher string escapes, so
 * the result is a complete literal including its surrounding quotes.
 */
function toStringLiteral(value: string): string {
  return JSON.stringify(value);
}

export const fragment = {
  /** An openCypher string literal, including the surrounding double quotes. */
  string(value: string): QueryFragment {
    return toQueryFragment(toStringLiteral(value));
  },

  /**
   * A property key or label, delimited by backticks. An embedded backtick is
   * doubled, which is how openCypher escapes it within a backtick-quoted name.
   * An empty name cannot identify anything and is reported rather than emitted.
   */
  identifier(name: string): QueryFragment {
    if (name === "") {
      throw new UnrepresentableValueError(
        "openCypher",
        "identifier",
        name,
        "An empty attribute name or label cannot be used in an openCypher query.",
      );
    }
    return toQueryFragment(`\`${name.replaceAll("`", "``")}\``);
  },

  /** An entity ID. openCypher only supports string IDs. */
  id(entityId: VertexId | EdgeId): QueryFragment {
    const rawId = getRawId(entityId);
    if (typeof rawId !== "string") {
      throw new Error(`Invalid ID type: ${typeof rawId} (${String(rawId)})`);
    }
    return toQueryFragment(toStringLiteral(rawId));
  },
};
