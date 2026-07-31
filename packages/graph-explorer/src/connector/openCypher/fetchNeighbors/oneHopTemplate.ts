import type { Criterion, NeighborsRequest } from "@/connector/useGEFetchTypes";

import { query } from "@/utils";

import { fragment } from "../fragments";

const criterionNumberTemplate = ({
  name,
  operator,
  value,
}: Omit<Criterion, "dataType">): string => {
  const key = `tgt.${fragment.identifier(name)}`;
  switch (operator.toLowerCase()) {
    case "eq":
    case "==":
    default:
      return `${key} = ${value}`;
    case "gt":
    case ">":
      return `${key} > ${value}`;
    case "gte":
    case ">=":
      return `${key} >= ${value}`;
    case "lt":
    case "<":
      return `${key} < ${value}`;
    case "lte":
    case "<=":
      return `${key} <= ${value}`;
    case "neq":
    case "!=":
      return `${key} <> ${value}`;
  }
};

const criterionStringTemplate = ({
  name,
  operator,
  value,
}: Omit<Criterion, "dataType">): string => {
  const key = `tgt.${fragment.identifier(name)}`;
  const literal = fragment.string(String(value));
  switch (operator.toLowerCase()) {
    case "eq":
    case "==":
    default:
      return `${key} = ${literal}`;
    case "neq":
    case "!=":
      return `${key} <> ${literal}`;
    case "like":
      return `${key} CONTAINS ${literal}`;
  }
};

const criterionDateTemplate = ({
  name,
  operator,
  value,
}: Omit<Criterion, "dataType">): string => {
  const key = `tgt.${fragment.identifier(name)}`;
  const literal = fragment.string(String(value));
  switch (operator.toLowerCase()) {
    case "eq":
    case "==":
    default:
      return `${key} = DateTime(${literal})`;
    case "gt":
    case ">":
      return `${key} > DateTime(${literal})`;
    case "gte":
    case ">=":
      return `${key} >= DateTime(${literal})`;
    case "lt":
    case "<":
      return `${key} < DateTime(${literal})`;
    case "lte":
    case "<=":
      return `${key} <= DateTime(${literal})`;
    case "neq":
    case "!=":
      return `${key} <> DateTime(${literal})`;
  }
};

const criterionTemplate = (criterion: Criterion): string => {
  switch (criterion.dataType) {
    case "Number":
      return criterionNumberTemplate(criterion);
    case "Date":
      return criterionDateTemplate(criterion);
    case "String":
    case undefined:
    default:
      return criterionStringTemplate(criterion);
  }
};

/**
 * @example
 * sourceId = "124"
 * vertexTypes = ["airport"]
 * limit = 10
 *
 * MATCH (v)-[e]-(tgt:airport)
 * WHERE ID(v) = "124"
 * WITH DISTINCT v, tgt
 * ORDER BY toInteger(ID(tgt))
 * LIMIT 10
 * MATCH (v)-[e]-(tgt)
 * RETURN
 *   collect(DISTINCT tgt) AS vObjects,
 *   collect(e) AS eObjects
 */
const oneHopTemplate = ({
  vertexId,
  filterByVertexTypes = [],
  filterCriteria = [],
  excludedVertices = new Set(),
  limit = 0,
}: Omit<NeighborsRequest, "vertexTypes">): string => {
  const formattedExcludedVertices =
    excludedVertices.size > 0
      ? `NOT ID(tgt) IN [${excludedVertices.values().map(fragment.id).toArray().join(", ")}]`
      : "";

  // List of possible vertex labels when there are multiple (single label is handled elsewhere)
  const formattedVertexTypes =
    filterByVertexTypes.length > 1
      ? `(${filterByVertexTypes
          .flatMap((type: string) => type.split("::"))
          .map((type: string) => `v:${fragment.identifier(type)}`)
          .join(" OR ")})`
      : "";

  // Specify node type for target if provided and only one
  const targetMatch =
    filterByVertexTypes.length == 1
      ? `tgt:${fragment.identifier(filterByVertexTypes[0])}`
      : `tgt`;

  // Combine all the WHERE conditions
  const whereConditions = [
    `ID(v) = ${fragment.id(vertexId)}`,
    formattedExcludedVertices,
    formattedVertexTypes,
    ...(filterCriteria?.map(criterionTemplate) ?? []),
  ]
    .filter(Boolean)
    .join(" AND ");

  if (limit > 0) {
    // When applying a limit, we must apply it to the set of distinct neighbors, which requires some additional steps
    return query`
      MATCH (v)-[e]-(${targetMatch})
      WHERE ${whereConditions}
      WITH DISTINCT v, tgt
      ORDER BY toInteger(ID(tgt))
      LIMIT ${limit}
      MATCH (v)-[e]-(tgt)
      RETURN
        collect(DISTINCT tgt) AS vObjects, 
        collect(e) AS eObjects
    `;
  }

  // Much faster and shorter query when no limit is provided
  return query`
    MATCH (v)-[e]-(${targetMatch})
    WHERE ${whereConditions}
    RETURN
      collect(DISTINCT tgt) AS vObjects, 
      collect(e) AS eObjects
  `;
};

export default oneHopTemplate;
