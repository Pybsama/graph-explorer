import type { QueryEngine } from "@shared/types";

import type { Branded } from "@/utils";

/**
 * A piece of query text that a template can interpolate without adding
 * delimiters of its own, because the fragment already carries whatever
 * delimiters its position requires.
 *
 * Produced by the per-query-language fragment modules — see
 * `src/connector/<query-language>/fragments.ts`. One language's fragment is not
 * valid in another.
 */
export type QueryFragment = Branded<string, "QueryFragment">;

/**
 * Marks text as a Query Fragment. The single place a fragment is minted, so
 * every construction path is auditable through the fragment modules.
 */
export function toQueryFragment(text: string): QueryFragment {
  return text as QueryFragment;
}

/**
 * Raised by a fragment constructor when a value cannot be represented in the
 * position it was given — a SPARQL IRI containing characters the syntax forbids,
 * or an empty identifier. The value is reported rather than altered: escaping is
 * impossible (an IRI reference is not a quoted context) and rewriting it —
 * percent-encoding, stripping characters — would silently address a different
 * resource. Callers that build a user-triggered query (search, filter) catch
 * this to tell the user the attribute cannot be searched, instead of letting a
 * malformed query reach the database.
 *
 * A single error type across all three languages so consumers handle one shape.
 * The `language` and `position` fields let a message name what could not be
 * represented without the consumer parsing the message text.
 */
export type FragmentPosition = "IRI" | "identifier";

export class UnrepresentableValueError extends Error {
  /** The query language whose constructor rejected the value. */
  readonly language: QueryEngine;
  /** The position that could not represent the value. */
  readonly position: FragmentPosition;
  /** The offending value, for logging and message context. */
  readonly value: string;

  constructor(
    language: QueryEngine,
    position: FragmentPosition,
    value: string,
    message: string,
  ) {
    super(message);
    this.name = "UnrepresentableValueError";
    this.language = language;
    this.position = position;
    this.value = value;
  }
}
