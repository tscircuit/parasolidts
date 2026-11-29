import { expect, test } from "bun:test"
import {
  Attribute,
  AttributeDefinition,
  AttributeIdentifier,
  EntityReference,
  Face,
  RealArray,
  Repository,
  getEntityColor,
} from "../lib"

test("getEntityColor skips unresolved preceding annotations and returns a defensive RGB copy", () => {
  const repo = new Repository()
  const faceRef = repo.add(new Face())
  const otherFaceRef = repo.add(new Face())

  const identifierRef = repo.add(
    new AttributeIdentifier({ value: "SDL/TYSA_COLOUR" }),
  )
  const definitionRef = repo.add(
    new AttributeDefinition({
      identifierRef,
      kindId: 8001,
      valueKinds: [2],
    }),
  )
  const valuesRef = repo.add(new RealArray({ values: [0.2, 0.4, 0.8] }))

  const validColorAttrRef = repo.add(
    new Attribute({
      definitionRef,
      ownerRef: faceRef,
      valueArrays: [valuesRef],
    }),
  )

  const mismatchedOwnerAttrRef = repo.add(
    new Attribute({
      definitionRef,
      ownerRef: otherFaceRef,
      nextAnnotation: validColorAttrRef,
      valueArrays: [repo.add(new RealArray({ values: [0.9, 0.1, 0.1] }))],
    }),
  )

  const unresolvedPrecedingAttrRef = repo.add(
    new Attribute({
      definitionRef: new EntityReference<AttributeDefinition>(999),
      ownerRef: faceRef,
      nextAnnotation: mismatchedOwnerAttrRef,
      valueArrays: [new EntityReference(998)],
    }),
  )

  const face = faceRef.resolve(repo)
  face.annotations = unresolvedPrecedingAttrRef

  const color = getEntityColor(repo, face)
  expect(color).toEqual([0.2, 0.4, 0.8])

  color![0] = 0.99
  expect(valuesRef.resolve(repo).values).toEqual([0.2, 0.4, 0.8])
  expect(getEntityColor(repo, face)).toEqual([0.2, 0.4, 0.8])
})
