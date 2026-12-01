import { describe, expect, it } from 'vitest'
import type { EngineItem } from '../src/lib/engine'
import { recipes } from '../src/data/recipes'
import { estimateUnitPrice } from '../src/data/prices'
import { detectEatOut, itemSpoilageProb, monteCarloPlan } from '../src/lib/stochastic'

/** Bộ dữ liệu đúng như kịch bản demo trong đặc tả. */
function demoInventory(): EngineItem[] {
  return [
    {
      name: 'Hành lá',
      category: 'rau',
      qty: 1,
      unit: 'bó',
      dExp: 1,
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      unitPrice: 5000,
    },
    {
      name: 'Cà chua',
      category: 'rau',
      qty: 3,
      unit: 'quả',
      dExp: 2,
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      unitPrice: 5000,
    },
    {
      name: 'Thịt ba chỉ',
      category: 'thit',
      qty: 1000,
      unit: 'g',
      dExp: 2,
      opened: true,
      correctCompartment: true,
      nearEthylene: false,
      unitPrice: 150,
    },
  ]
}

const options = { runs: 1000, pEatOut: 0.25, seed: 7, horizonDays: 3, limit: 6 }

describe('monte carlo planning', () => {
  it('puts the dish that rescues the expensive pork first', () => {
    const plan = monteCarloPlan(demoInventory(), [], recipes, options)
    expect(plan.length).toBeGreaterThan(0)
    expect(plan[0].recipe.req.some((item) => item.name === 'Thịt ba chỉ')).toBe(true)
  })

  it('reports expected waste in đồng and risk as a percentage', () => {
    const plan = monteCarloPlan(demoInventory(), [], recipes, options)
    const top = plan[0]
    expect(top.expectedWaste).toBeGreaterThanOrEqual(0)
    expect(top.expectedWaste).toBeLessThan(150_000)
    expect(top.riskProb).toBeGreaterThanOrEqual(0)
    expect(top.riskProb).toBeLessThanOrEqual(100)
  })

  it('ranks a pork dish above a spring-onion-only dish', () => {
    const plan = monteCarloPlan(demoInventory(), [], recipes, options)
    const pork = plan.findIndex((meal) =>
      meal.recipe.req.some((item) => item.name === 'Thịt ba chỉ'),
    )
    const onion = plan.findIndex((meal) =>
      meal.recipe.req.some((item) => item.name === 'Hành lá') &&
      !meal.recipe.req.some((item) => item.name === 'Thịt ba chỉ'),
    )
    expect(pork).toBeGreaterThanOrEqual(0)
    if (onion >= 0) expect(pork).toBeLessThan(onion)
  })

  it('is deterministic for the same seed', () => {
    const a = monteCarloPlan(demoInventory(), [], recipes, options)
    const b = monteCarloPlan(demoInventory(), [], recipes, options)
    expect(a.map((meal) => meal.recipe.id)).toEqual(b.map((meal) => meal.recipe.id))
    expect(a[0].expectedWaste).toBeCloseTo(b[0].expectedWaste, 6)
  })

  it('never suggests a dish that uses nothing in the fridge', () => {
    const plan = monteCarloPlan(demoInventory(), [], recipes, options)
    expect(plan.every((meal) => meal.available.length > 0)).toBe(true)
  })
})

describe('spoilage risk per item', () => {
  it('flags spring onions and opened pork as high risk within 3 days', () => {
    const risk = itemSpoilageProb(demoInventory(), 3)
    expect(risk['hanh la']).toBeGreaterThan(0.6)
    expect(risk['thit ba chi']).toBeGreaterThan(0.6)
  })

  it('raises risk when today is skipped', () => {
    const normal = itemSpoilageProb(demoInventory(), 3)
    const skipped = itemSpoilageProb(demoInventory(), 3, { skipToday: true })
    expect(skipped['thit ba chi']).toBeGreaterThanOrEqual(normal['thit ba chi'])
  })

  it('keeps long-life food below the alarm level', () => {
    const risk = itemSpoilageProb(
      [{ ...demoInventory()[0], name: 'Gạo', category: 'do_kho', dExp: 180, unitPrice: 25000 }],
      3,
    )
    expect(risk.gao).toBeLessThan(0.1)
  })
})

describe('unit price estimation', () => {
  it('prices pork per gram when the item is weighed in grams', () => {
    expect(estimateUnitPrice('Thịt ba chỉ', 'thit', 'g')).toBe(150)
    expect(estimateUnitPrice('Thịt ba chỉ', 'thit', 'kg')).toBe(150_000)
  })

  it('prices spring onions per bunch', () => {
    expect(estimateUnitPrice('Hành lá', 'rau', 'bó')).toBe(5000)
  })

  it('falls back to the category price for unknown food', () => {
    expect(estimateUnitPrice('Món lạ', 'thit', 'kg')).toBeGreaterThan(0)
  })
})

describe('voice intent', () => {
  it('hears the family eating out tonight', () => {
    expect(detectEatOut('Hôm nay tôi đi ăn ngoài')).toBe(true)
    expect(detectEatOut('tối nay không nấu cơm')).toBe(true)
    expect(detectEatOut('ra ngoài ăn nhé')).toBe(true)
    expect(detectEatOut('đi ăn với bạn')).toBe(true)
  })

  it('does not treat adding food as eating out', () => {
    expect(detectEatOut('thêm 2 quả trứng gà')).toBe(false)
    expect(detectEatOut('trong tủ còn gì')).toBe(false)
  })
})
