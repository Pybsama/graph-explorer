import { createEdgeId, createVertexId } from "@/core";

import { UnrepresentableValueError } from "../queryFragment";
import { fragment } from "./fragments";

describe("fragment.string", () => {
  it("should wrap the value in single quotes", () => {
    expect(fragment.string("test")).toEqual("'test'");
  });

  it("should preserve surrounding whitespace", () => {
    expect(fragment.string(" te st ")).toEqual("' te st '");
  });

  it("should produce an empty literal for an empty string", () => {
    expect(fragment.string("")).toEqual("''");
  });

  it("should escape a single quote", () => {
    expect(fragment.string("te'st")).toEqual("'te\\'st'");
  });

  it("should leave a double quote alone, since it needs no escaping", () => {
    expect(fragment.string('te"st')).toEqual("'te\"st'");
  });

  it("should escape a backslash", () => {
    expect(fragment.string("te\\st")).toEqual("'te\\\\st'");
  });

  it("should escape a control character", () => {
    expect(fragment.string("a\nb")).toEqual("'a\\nb'");
  });

  it("should leave a dollar sign alone, so a Groovy engine does not interpolate it", () => {
    expect(fragment.string("cost is $total")).toEqual("'cost is $total'");
    expect(fragment.string("has ${1 + 1} braces")).toEqual(
      "'has ${1 + 1} braces'",
    );
  });
});

describe("fragment.identifier", () => {
  it("should wrap the name in single quotes", () => {
    expect(fragment.identifier("city")).toEqual("'city'");
  });

  it("should preserve spaces in the name", () => {
    expect(fragment.identifier("home city")).toEqual("'home city'");
  });

  it("should escape a single quote", () => {
    expect(fragment.identifier("ci'ty")).toEqual("'ci\\'ty'");
  });

  it("should escape a backslash", () => {
    expect(fragment.identifier("ci\\ty")).toEqual("'ci\\\\ty'");
  });

  it("should leave a dollar sign alone", () => {
    expect(fragment.identifier("wei$rd")).toEqual("'wei$rd'");
  });

  it("should report an empty name as unrepresentable", () => {
    expect(() => fragment.identifier("")).toThrow(UnrepresentableValueError);
  });
});

describe("fragment.id", () => {
  it("should wrap a string ID in single quotes", () => {
    expect(fragment.id(createVertexId("124"))).toEqual("'124'");
  });

  it("should accept an edge ID", () => {
    expect(fragment.id(createEdgeId("e1"))).toEqual("'e1'");
  });

  it("should add the long suffix to a numeric ID", () => {
    expect(fragment.id(createVertexId(124))).toEqual("124L");
  });

  it("should escape a single quote in a string ID", () => {
    expect(fragment.id(createVertexId("1'2"))).toEqual("'1\\'2'");
  });
});
