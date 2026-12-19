import { expect, test } from "bun:test"
import { Point, Repository, parseRepository } from "../lib"

const stream = (...records: string[]) =>
  new Repository().header.getString() + records.join("") + "1 0 "

test("Repository.add allocates IDs safely without spread overflow or NaN poisoning", () => {
  const existing = new Point({ id: 5 })
  const repo = new Repository({ entities: [existing] })
  existing.id = Number.NaN
  const added = new Point()
  const ref = repo.add(added)
  expect(ref.id).toBe(1)
  expect(added.id).toBe(1)

  const big = new Repository({
    entities: Array.from(
      { length: 130_000 },
      (_, i) => new Point({ id: i + 1 }),
    ),
  })
  expect(big.add(new Point()).id).toBe(130_001)
})

test("parseRepository handles large streams in linear time and rejects float/scientific XT integers", () => {
  const records = Array.from({ length: 20_000 }, (_, i) => `82 0 ${i + 1} `)
  const parsed = parseRepository(stream(...records))
  expect(parsed.fullyParsed).toBe(true)
  expect(parsed.getChildren()).toHaveLength(20_000)

  expect(() => parseRepository(stream("82 1 1.0 42 "))).toThrow(/Invalid XT/)
  expect(() => parseRepository(stream("82 1 1e2 42 "))).toThrow(/Invalid XT/)
  expect(() => parseRepository(stream("82 1.0 1 42 "))).toThrow(/Invalid XT/)
  expect(() => parseRepository(stream("82.0 1 1 42 "))).toThrow(/Invalid XT/)
})

test("serializeFields rejects non-EntityReference pointer values cleanly", () => {
  const point = new Point({ id: 1 })
  ;(point as unknown as Record<string, unknown>).ownerRef = { id: 2 }
  expect(() => point.toSource()).toThrow("Expected EntityReference or null")
})
