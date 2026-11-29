import {
  Attribute,
  AttributeDefinition,
  AttributeIdentifier,
  RealArray,
} from "./attributes"
import { type Entity, EntityReference } from "./entity"

/** Read a native standard RGB attribute attached directly to an entity. */
export function getEntityColor(
  repository: { get(id: number): Entity | undefined },
  entity: Entity,
): [number, number, number] | undefined {
  const annotation = entity
    .getFields()
    .find((entry) => entry.name === "annotations")?.value
  let id = annotation instanceof EntityReference ? annotation.id : 0
  const visited = new Set<number>()

  while (id && !visited.has(id)) {
    visited.add(id)
    const attribute = repository.get(id)
    if (!(attribute instanceof Attribute)) return undefined

    const definition = attribute.definitionRef
      ? repository.get(attribute.definitionRef.id)
      : undefined
    const identifier =
      definition instanceof AttributeDefinition && definition.identifierRef
        ? repository.get(definition.identifierRef.id)
        : undefined

    if (
      definition instanceof AttributeDefinition &&
      identifier instanceof AttributeIdentifier &&
      (!attribute.ownerRef ||
        entity.id === 0 ||
        attribute.ownerRef.id === entity.id) &&
      attribute.valueArrays.length === 1 &&
      ((identifier.value === "SDL/TYSA_COLOUR" && definition.kindId === 8001) ||
        (identifier.value === "SDL/TYSA_COLOUR_2" &&
          definition.kindId === 8040))
    ) {
      const realArrayRef = attribute.valueArrays[0]
      const realArray = realArrayRef
        ? repository.get(realArrayRef.id)
        : undefined
      if (realArray instanceof RealArray && realArray.values.length === 3) {
        const [red, green, blue] = realArray.values
        if (
          typeof red === "number" &&
          red >= 0 &&
          red <= 1 &&
          typeof green === "number" &&
          green >= 0 &&
          green <= 1 &&
          typeof blue === "number" &&
          blue >= 0 &&
          blue <= 1
        ) {
          return [red, green, blue]
        }
      }
    }

    id = attribute.nextAnnotation?.id ?? 0
  }

  return undefined
}
