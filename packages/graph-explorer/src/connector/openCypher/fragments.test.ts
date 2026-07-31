import { createEdgeId, createVertexId } from "@/core";

import { UnrepresentableValueError } from "../queryFragment";
import { fragment } from "./fragments";

describe("fragment.string", () => {
  it("should wrap the value in double quotes", () => {
    expect(fragment.string("test")).toEqual('"test"');
  });

  it("should preserve surrounding whitespace", () => {
    expect(fragment.string(" te st ")).toEqual('" te st "');
  });

  it("should produce an empty literal for an empty string", () => {
    expect(fragment.string("")).toEqual('""');
  });

  it("should escape a double quote", () => {
    expect(fragment.string('te"st')).toEqual('"te\\"st"');
  });

  it("should escape a backslash", () => {
    expect(fragment.string("te\\st")).toEqual('"te\\\\st"');
  });

  it("should escape a control character", () => {
    expect(fragment.string("a\nb")).toEqual('"a\\nb"');
  });

  it("should leave a single quote alone, since it needs no escaping", () => {
    expect(fragment.string("t'est")).toEqual('"t\'est"');
  });
});

describe("fragment.identifier", () => {
  it("should wrap the name in backticks", () => {
    expect(fragment.identifier("airport")).toEqual("`airport`");
  });

  it("should preserve spaces in the name", () => {
    expect(fragment.identifier("home airport")).toEqual("`home airport`");
  });

  it("should double an embedded backtick", () => {
    expect(fragment.identifier("ai`rport")).toEqual("`ai``rport`");
  });

  it("should report an empty name as unrepresentable", () => {
    expect(() => fragment.identifier("")).toThrow(UnrepresentableValueError);
  });
});

describe("fragment.id", () => {
  it("should wrap a string ID in double quotes", () => {
    expect(fragment.id(createVertexId("124"))).toEqual('"124"');
  });

  it("should accept an edge ID", () => {
    expect(fragment.id(createEdgeId("e1"))).toEqual('"e1"');
  });

  it("should throw for a numeric ID, which openCypher does not support", () => {
    expect(() => fragment.id(createVertexId(124))).toThrow(
      "Invalid ID type: number",
    );
  });

  it("should escape a double quote in a string ID", () => {
    expect(fragment.id(createVertexId('1"2'))).toEqual('"1\\"2"');
  });
});
