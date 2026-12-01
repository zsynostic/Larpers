import { describe, expect, it } from 'vitest'
import type { Member, Recipe } from '../src/types'
import { recipes } from '../src/data/recipes'
import {
  effectiveExpiry,
  filterAllergens,
  matchesAllergen,
  planMeals,
  rescueMeals,
  scoreRecipe,
  urgency,
  effectiveDaysForInventory,
} from '../src/lib/engine'
import { normalizeName } from '../src/lib/normalize'
import {
  applyPartialUse,
  autoOpensOnUse,
  consumePresets,
  deleteCountsAsWaste,
  isCountUnit,
  matchesFoodFilter,
  mergeInventory,
} from '../src/lib/items'
import { cleanFoodName, parseQuickAdd, parseReceipt } from '../src/lib/parse'
import { answerChat } from '../src/lib/chat'
import { createSeedState } from '../src/data/seed'
import { veryfiToText } from '../src/lib/ocr'

const vegetarianMember: Member = {
  id: 'm1',
  name: 'Linh',
  allergens: ['Tôm'],
  diet: ['chay'],
  healthRisks: [],
}

describe('normalize and allergens', () => {
  it('keeps Cá and Cà chua distinct', () => {
    expect(normalizeName('Cá')).toBe('ca')
    expect(normalizeName('Cà chua')).toBe('ca chua')
    expect(normalizeName('Đậu phụ')).toBe('dau phu')
  })

  it('matches Trứng with Trứng gà but not Cá with Cà chua', () => {
    expect(matchesAllergen('Trứng gà', 'Trứng')).toBe(true)
    expect(matchesAllergen('Cà chua', 'Cá')).toBe(false)
    expect(matchesAllergen('Cá thu', 'Cá')).toBe(true)
    expect(matchesAllergen('Tôm sú', 'Tôm')).toBe(true)
    expect(matchesAllergen('Bò', 'Sữa')).toBe(false)
    expect(matchesAllergen('Sữa tươi', 'Sữa')).toBe(true)
    expect(matchesAllergen('Tôm sú', 'Hải sản')).toBe(true)
  })

  it('catches gluten in oats, beer and biscuits', () => {
    expect(matchesAllergen('Yến mạch', 'Gluten')).toBe(true)
    expect(matchesAllergen('Bia', 'Gluten')).toBe(true)
    expect(matchesAllergen('Bánh quy', 'Gluten')).toBe(true)
    expect(matchesAllergen('Ngũ cốc', 'Gluten')).toBe(true)
    expect(matchesAllergen('Bánh mì', 'Gluten')).toBe(true)
    expect(matchesAllergen('Gạo', 'Gluten')).toBe(false)
    expect(matchesAllergen('Cà chua', 'Gluten')).toBe(false)
  })

  it('filters shrimp and non-vegetarian recipes', () => {
    const feasible = filterAllergens(recipes, [vegetarianMember])
    expect(Array.isArray(feasible)).toBe(true)
    const names = (feasible as Recipe[]).map((recipe) => recipe.name)
    expect(names).not.toContain('Tôm rim thịt ba chỉ')
    expect(names).not.toContain('Thịt kho trứng')
    expect(names).toContain('Cà chua trứng đậu phụ')
  })

  it('returns safe refusal when nothing is safe', () => {
    const member: Member = {
      id: 'm2',
      name: 'Khách',
      allergens: ['Cà chua', 'Trứng', 'Đậu phụ'],
      diet: ['chay'],
      healthRisks: [],
    }
    const result = filterAllergens(recipes, [member])
    expect(Array.isArray(result)).toBe(false)
    if (!Array.isArray(result)) {
      expect(result.status).toBe('SAFE_REFUSAL')
    }
  })
})

describe('engine math', () => {
  it('applies opened limit and compartment penalty', () => {
    const normal = {
      name: 'Thịt heo',
      category: 'thit',
      qty: 1,
      unit: 'g',
      dExp: 4,
      opened: true,
      correctCompartment: true,
      nearEthylene: false,
    }
    const wrong = { ...normal, correctCompartment: false }
    expect(effectiveExpiry(normal)).toBe(2)
    expect(effectiveExpiry(wrong)).toBe(0.4)
  })

  it('uses hyperbolic urgency', () => {
    expect(urgency(0)).toBe(10)
    expect(urgency(-1)).toBe(10)
    expect(urgency(7)).toBeCloseTo(1 / 7.1)
  })

  it('applies health factors', () => {
    const recipe: Recipe = {
      id: 'r',
      name: 'Thịt kho',
      prepTimeMin: 30,
      isVegetarian: false,
      riskTags: ['gout', 'tieu_duong'],
      image: '',
      description: '',
      req: [
        { name: 'Thịt ba chỉ', amount: 1, unit: 'g' },
        { name: 'Cơm nguội', amount: 1, unit: 'chén' },
      ],
      opt: [],
      steps: [],
    }
    const result = scoreRecipe(
      recipe,
      { 'thit ba chi': 1, 'com nguoi': 1 },
      [
        { id: 'a', name: 'Ông', allergens: [], diet: [], healthRisks: ['gout'] },
        { id: 'b', name: 'Bà', allergens: [], diet: [], healthRisks: ['tieu_duong'] },
      ],
    )
    expect(result.score).toBeCloseTo(2 * 0.3 * 0.4)
  })
})

describe('meal planning', () => {
  it('rescues inventory and does not repeat a recipe', () => {
    const inventory = [
      { name: 'Cà chua', category: 'rau', qty: 6, unit: 'quả', dExp: 2, opened: false, correctCompartment: true, nearEthylene: false },
      { name: 'Trứng gà', category: 'trung', qty: 8, unit: 'quả', dExp: 4, opened: false, correctCompartment: true, nearEthylene: false },
      { name: 'Đậu phụ', category: 'dau_phu', qty: 2, unit: 'bìa', dExp: 3, opened: false, correctCompartment: true, nearEthylene: false },
      { name: 'Hành lá', category: 'rau', qty: 4, unit: 'nhánh', dExp: 1, opened: false, correctCompartment: true, nearEthylene: false },
    ]
    const plan = planMeals(inventory, [vegetarianMember], recipes, 3)
    expect(plan.status).toBe('OK')
    const ids = plan.schedule.map((meal) => meal.recipe.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(plan.schedule[0].recipe.name).toBe('Cà chua trứng đậu phụ')
  })

  it('returns a safe refusal without mutating input', () => {
    const inventory = [
      { name: 'Cà chua', category: 'rau', qty: 2, unit: 'quả', dExp: 2, opened: false, correctCompartment: true, nearEthylene: false },
    ]
    const member: Member = {
      id: 'm',
      name: 'Khách',
      allergens: ['Cà chua', 'Trứng', 'Đậu phụ'],
      diet: ['chay'],
      healthRisks: [],
    }
    const before = JSON.stringify(inventory)
    const plan = planMeals(inventory, [member], recipes, 3)
    expect(plan.status).toBe('SAFE_REFUSAL')
    expect(JSON.stringify(inventory)).toBe(before)
  })
})

describe('quick add parser', () => {
  it('parses quantity, unit and name', () => {
    const parsed = parseQuickAdd('2 chai sữa tươi')
    expect(parsed.name).toBe('Sữa tươi')
    expect(parsed.qty).toBe(2)
    expect(parsed.unit).toBe('chai')
    expect(parsed.category).toBe('sua')
    expect(parsed.compartment).toBe('cooler')
  })

  it('parses expiry and defaults', () => {
    const parsed = parseQuickAdd('thêm 3 quả trứng gà hạn 5 ngày')
    expect(parsed.name).toBe('Trứng gà')
    expect(parsed.qty).toBe(3)
    expect(parsed.unit).toBe('quả')
    expect(parsed.daysLeft).toBe(5)
  })

  it('defaults milk to a bottle', () => {
    const parsed = parseQuickAdd('sữa tươi')
    expect(parsed.qty).toBe(1)
    expect(parsed.unit).toBe('chai')
  })

  it('detects freezer and opened milk', () => {
    const parsed = parseQuickAdd('1 kg thịt ba chỉ ngăn đông')
    expect(parsed.compartment).toBe('freezer')
    expect(parsed.unit).toBe('kg')

    const milk = parseQuickAdd('sữa tươi đã mở nắp')
    expect(milk.opened).toBe(true)
  })
})

describe('regressions from group review', () => {
  const base = (over: Partial<Record<string, unknown>> = {}) => ({
    name: 'Cà chua',
    category: 'rau',
    qty: 2,
    unit: 'quả',
    dExp: 2,
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    ...over,
  })

  it('never plans an expired item', () => {
    const inventory = [base({ name: 'Hành lá', dExp: -1, qty: 4 })]
    const plan = planMeals(inventory, [], recipes, 1)
    expect(plan.status).toBe('OK')
    expect(plan.schedule.every((meal) => !meal.available.includes('Hành lá'))).toBe(true)
  })

  it('reports urgent items the planner could not use', () => {
    const inventory = [base({ name: 'Thịt ba chỉ', category: 'thit', qty: 1000, unit: 'g', dExp: 2 })]
    const plan = planMeals(inventory, [vegetarianMember], recipes, 1)
    expect(plan.status).toBe('OK')
    expect(plan.unused.some((entry) => entry.name === 'Thịt ba chỉ')).toBe(true)
    expect(plan.unused.find((entry) => entry.name === 'Thịt ba chỉ')?.reason).toContain('chay')
  })

  it('prefers a large quantity close to expiry', () => {
    const inventory = [
      base({ name: 'Cơm nguội', category: 'com', qty: 2, unit: 'chén', dExp: 2 }),
      base({ name: 'Trứng gà', category: 'trung', qty: 8, unit: 'quả', dExp: 5 }),
    ]
    const plan = planMeals(inventory, [], recipes, 1)
    expect(plan.schedule[0].recipe.name).toBe('Cơm chiên trứng')
  })

  it('automatically treats use of packaged milk as opening it', () => {
    const milk = {
      id: 'milk',
      name: 'Sữa tươi',
      category: 'sua' as const,
      qty: 1,
      unit: 'chai',
      expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      compartment: 'cooler' as const,
      addedAt: new Date().toISOString(),
    }

    expect(autoOpensOnUse(milk)).toBe(true)
    const after = applyPartialUse(milk, 0.25, autoOpensOnUse(milk))
    expect(after.opened).toBe(true)
    expect(effectiveDaysForInventory(after)).toBeLessThanOrEqual(7)
  })

  it('auto-opens dairy products across packaging types when used', () => {
    const unopenedMilk = {
      id: 'yogurt',
      name: 'Sữa chua',
      category: 'sua' as const,
      qty: 1,
      unit: 'hộp',
      expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      compartment: 'cooler' as const,
      addedAt: new Date().toISOString(),
    }
    expect(autoOpensOnUse(unopenedMilk)).toBe(true)
  })

  it('does not treat unpackaged produce as opening a container', () => {
    const tomato = {
      id: 'tomato',
      name: 'Cà chua',
      category: 'rau' as const,
      qty: 4,
      unit: 'quả',
      expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      compartment: 'cooler' as const,
      addedAt: new Date().toISOString(),
    }

    expect(autoOpensOnUse(tomato)).toBe(false)
  })

  it('recalculates expiry after partial use with opened lid', () => {
    const item = {
      id: 'i1',
      name: 'Sữa tươi',
      category: 'sua' as const,
      qty: 1,
      unit: 'l',
      expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      compartment: 'cooler' as const,
      addedAt: new Date().toISOString(),
    }
    const after = applyPartialUse(item, 0.5, true)
    expect(after.qty).toBe(0.5)
    expect(after.opened).toBe(true)
    expect(effectiveDaysForInventory(after)).toBeLessThanOrEqual(7)
  })

  it('activates ethylene when adding a banana next to greens', () => {
    const greens = {
      id: 'g1',
      name: 'Rau cải xanh',
      category: 'rau' as const,
      qty: 200,
      unit: 'g',
      expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      opened: false,
      correctCompartment: true,
      nearEthylene: false,
      compartment: 'cooler' as const,
      addedAt: new Date().toISOString(),
    }
    const banana = {
      ...greens,
      id: 'b1',
      name: 'Chuối',
      category: 'trai_cay' as const,
      qty: 3,
      unit: 'quả',
    }
    const merged = mergeInventory([greens], banana)
    const greensAfter = merged.find((item) => item.name === 'Rau cải xanh')
    expect(greensAfter?.nearEthylene).toBe(true)
    expect(greensAfter?.ethyleneRisk).toBe(true)
  })

  it('understands lạng and kí', () => {
    const lang = parseQuickAdd('2 lạng thịt bò')
    expect(lang.qty).toBe(200)
    expect(lang.unit).toBe('g')

    const ki = parseQuickAdd('1 kí cà chua')
    expect(ki.qty).toBe(1)
    expect(ki.unit).toBe('kg')
  })

  it('fixes the Sữa bòư typo', () => {
    expect(parseQuickAdd('2 hộp sữa bòư').name).toBe('Sữa bò')
    expect(parseQuickAdd('sữa bò ư').name).toBe('Sữa bò')
  })
})

describe('empty fridge', () => {
  it('suggests nothing when the fridge is empty', () => {
    const plan = planMeals([], [], recipes, 3)
    expect(plan.status).toBe('OK')
    expect(plan.schedule).toHaveLength(0)
  })
})

describe('receipt parsing', () => {
  it('reads OCR.space tab-separated table rows', () => {
    const text = [
      '[Note: the helloworld demo key is for testing only]',
      'SIEU THI GO!\t',
      'Sua tuoi\t2\tchai\t36000\t',
      'Thit ba chi\t1\tkg\t180000\t',
      'Trung ga\t10\tqua\t45000\t',
      'Tong cong: 285000',
    ].join('\n')
    const items = parseReceipt(text)
    const names = items.map((item) => item.name)
    expect(names).toContain('Sữa tươi')
    expect(names).toContain('Thịt ba chỉ')
    const milk = items.find((item) => item.name === 'Sữa tươi')
    expect(milk?.qty).toBe(2)
    expect(milk?.unit).toBe('chai')
    const pork = items.find((item) => item.name === 'Thịt ba chỉ')
    expect(pork?.qty).toBe(1)
    expect(pork?.unit).toBe('kg')
  })

  it('reads Mistral markdown tables', () => {
    const text = [
      '| Món | SL | Đơn vị |',
      '| --- | --- | --- |',
      '| Cà chua | 4 | quả |',
      '| Trứng gà | 10 | quả |',
    ].join('\n')
    const items = parseReceipt(text)
    expect(items.map((item) => item.name)).toEqual(['Cà chua', 'Trứng gà'])
    expect(items[0].qty).toBe(4)
  })
})

describe('veryfi mapping', () => {
  it('turns line items into quick-add lines', () => {
    const text = veryfiToText({
      vendor: { name: 'GO!' },
      total: 285000,
      line_items: [
        { description: 'Sua tuoi', quantity: 2, unit_of_measure: 'chai', total: 36000 },
        { description: 'Thit ba chi', quantity: 1, unit_of_measure: 'kg', total: 180000 },
        { description: 'Trung ga', quantity: 10, unit_of_measure: 'qua', total: 45000 },
        { description: 'Giam gia', quantity: null, unit_of_measure: null, total: -5000 },
      ],
    })
    expect(text.split('\n')).toEqual([
      '2 chai Sua tuoi',
      '1 kg Thit ba chi',
      '10 qua Trung ga',
    ])
    const items = parseReceipt(text)
    expect(items.map((item) => item.name)).toEqual(['Sữa tươi', 'Thịt ba chỉ', 'Trứng gà'])
    expect(items[0].qty).toBe(2)
    expect(items[0].unit).toBe('chai')
    expect(items[1].qty).toBe(1)
    expect(items[1].unit).toBe('kg')
    expect(items[2].qty).toBe(10)
    expect(items[2].unit).toBe('quả')
  })
})

describe('veryfi newline units', () => {
  it('pulls the unit out of a multi-line description', () => {
    const text = veryfiToText({
      line_items: [
        { description: 'Thit ba chi', quantity: 1, unit_of_measure: 'kg', total: 180000 },
        { description: 'Trung ga\nqua', quantity: 10, unit_of_measure: null, total: 45000 },
        { description: 'Ca chua\nqua', quantity: 4, unit_of_measure: null, total: 24000 },
      ],
    })
    expect(text.split('\n')).toEqual([
      '1 kg Thit ba chi',
      '10 qua Trung ga',
      '4 qua Ca chua',
    ])
    const items = parseReceipt(text)
    expect(items.map((i) => `${i.name}|${i.qty}|${i.unit}`)).toEqual([
      'Thịt ba chỉ|1|kg',
      'Trứng gà|10|quả',
      'Cà chua|4|quả',
    ])
  })
})

describe('name cleaning', () => {
  it('cleans long receipt names', () => {
  expect(cleanFoodName('Bánh giò nhân thịt thọ phát 150g (cb)')).toBe('Bánh giò nhân thịt')
  expect(cleanFoodName('Sữa tươi tiệt trùng Vinamilk 100% 1L')).toBe('Sữa tươi tiệt trùng')
  expect(cleanFoodName('Nước mắm cá cơm 500ml')).toBe('Nước mắm cá cơm')
  expect(cleanFoodName('Cà chua bi 500 g')).toBe('Cà chua bi')
  expect(parseQuickAdd('Bánh giò nhân thịt thọ phát 150g (cb)').name).toBe('Bánh giò nhân thịt')
  expect(parseReceipt('2 hop Sua tuoi\n1 Banh gio nhan thit tho phat 150g (cb)').map(i=>i.name)).toEqual(['Sữa tươi','Bánh giò nhân thịt'])
  })
})

const CLEAN_CASES: Array<[string, string]> = [
  ['Bánh giò nhân thịt thọ phát 150g (cb)', 'Bánh giò nhân thịt'],
  ['Sữa tươi Vinamilk 100% 1L', 'Sữa tươi'],
  ['Nước mắm cá cơm Nam Ngư 500ml', 'Nước mắm cá cơm'],
  ['THỊT BA CHỈ', 'Thịt ba chỉ'],
  ['BANH GIO NHAN THIT THO PHAT 150G (CB)', 'Bánh giò nhân thịt'],
  ['Cà chua bi 500 g', 'Cà chua bi'],
  ['Trứng gà', 'Trứng gà'],
  ['Hành lá 3 bó', 'Hành lá'],
  ['Bún Chả Hà Nội', 'Bún chả'],
  ['Sữa tươi TH True Milk', 'Sữa tươi'],
]

describe('name cleaning', () => {
  it('strips pack size, codes and brand tails', () => {
    for (const [input, want] of CLEAN_CASES) {
      expect(cleanFoodName(input), input).toBe(want)
    }
  })
})

const ACCENT_CASES: Array<[string, string]> = [
  ['banh gio nhan thit tho phat 150g (cb)', 'Bánh giò nhân thịt'],
  ['BANH GIO NHAN THIT THO PHAT 150G (CB)', 'Bánh giò nhân thịt'],
  ['sua tuoi Vinamilk 100% 1L', 'Sữa tươi'],
  ['nuoc mam ca com Nam Ngu 500ml', 'Nước mắm cá cơm'],
  ['ca chua bi 500 g', 'Cà chua bi'],
  ['thit ba chi', 'Thịt ba chỉ'],
  ['Bánh giò nhân thịt thọ phát 150g (cb)', 'Bánh giò nhân thịt'],
  ['Cà chua bi 500 g', 'Cà chua bi'],
]

describe('name cleaning and accents', () => {
  it('cleans and restores diacritics', () => {
    for (const [input, want] of ACCENT_CASES) {
      expect(cleanFoodName(input), input).toBe(want)
    }
  })

  it('restores diacritics on quick add', () => {
    expect(parseQuickAdd('2 hop sua tuoi').name).toBe('Sữa tươi')
    expect(parseQuickAdd('1 banh gio nhan thit 150g (cb)').name).toBe('Bánh giò nhân thịt')
  })
})

describe('counting units', () => {
  it('treats eggs, fruit and packs as countable', () => {
    for (const unit of ['quả', 'trái', 'củ', 'nhánh', 'bó', 'gói', 'lon', 'hộp', 'bìa', 'chén', 'cái', 'tép']) {
      expect(isCountUnit(unit)).toBe(true)
    }
  })

  it('keeps weights and volumes fractional', () => {
    for (const unit of ['kg', 'g', 'l', 'ml', 'lít', 'muỗng']) {
      expect(isCountUnit(unit)).toBe(false)
    }
  })

  it('offers only whole presets for countable food', () => {
    const presets = consumePresets(8, 'quả')
    expect(presets.map((preset) => preset.value)).toEqual([1, 4, 8])
    expect(presets.every((preset) => Number.isInteger(preset.value))).toBe(true)
  })

  it('never offers a preset above what is left', () => {
    const presets = consumePresets(3, 'quả')
    expect(presets.every((preset) => preset.value >= 1 && preset.value <= 3)).toBe(true)
    expect(presets[presets.length - 1].value).toBe(3)
  })

  it('still offers halves for weights', () => {
    const presets = consumePresets(2, 'kg')
    expect(presets.map((preset) => preset.value)).toEqual([1, 0.67, 0.5, 2])
  })
})

describe('natural language chat', () => {
  const state = () => {
    const base = createSeedState()
    return {
      ...base,
      inventory: [
        { ...base.inventory[0], id: 'x1', name: 'Cà chua', qty: 4, unit: 'quả', category: 'rau' as const },
        { ...base.inventory[0], id: 'x2', name: 'Trứng gà', qty: 8, unit: 'quả', category: 'trung' as const },
      ],
    }
  }
  const plan = { status: 'OK', schedule: [], shoppingList: [], expiryAlerts: [], unused: [], blockedCount: 0 } as never

  it('understands “tủ còn cà chua không?”', () => {
    const reply = answerChat('tủ còn cà chua không?', state(), plan)
    expect(reply.text).toContain('Cà chua')
    expect(reply.text).toContain('4 quả')
    expect(reply.text).not.toContain('chưa hiểu')
  })

  it('understands “còn trứng không”', () => {
    const reply = answerChat('còn trứng không', state(), plan)
    expect(reply.text).toContain('Trứng gà')
  })

  it('says a missing food is not in the fridge', () => {
    const reply = answerChat('có cá hồi không?', state(), plan)
    expect(reply.text).toContain('không')
  })
})

describe('merging stock keeps the older expiry', () => {
  const make = (qty: number, days: number) => ({
    id: 'm1',
    name: 'Trứng gà',
    category: 'trung' as const,
    qty,
    unit: 'quả',
    expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    compartment: 'cooler' as const,
    addedAt: new Date().toISOString(),
  })

  it('keeps 3 old eggs expiring first when 10 fresh ones arrive', () => {
    const merged = mergeInventory([make(3, 1)], { ...make(10, 20), id: 'm2' })
    expect(merged).toHaveLength(1)
    expect(merged[0].qty).toBe(13)
    expect(effectiveDaysForInventory(merged[0])).toBeLessThanOrEqual(1)
  })
})

describe('waste accounting on delete', () => {
  it('records expired food as waste instead of silently dropping it', () => {
    expect(deleteCountsAsWaste(true)).toBe(true)
    expect(deleteCountsAsWaste(false)).toBe(false)
  })
})

describe('voice units', () => {
  it('understands “cân” like kilo', () => {
    const parsed = parseQuickAdd('1 cân thịt ba chỉ')
    expect(parsed.qty).toBe(1)
    expect(parsed.unit).toBe('kg')
  })
})

describe('separate vegetarian meals', () => {
  const base = (over: Partial<Record<string, unknown>> = {}) => ({
    name: 'Thịt ba chỉ',
    category: 'thit',
    qty: 500,
    unit: 'g',
    dExp: 2,
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    ...over,
  })

  it('blocks non-vegetarian dishes when the family eats together', () => {
    const plan = planMeals([base()], [vegetarianMember], recipes, 1)
    expect(plan.status).toBe('OK')
    expect(plan.schedule.every((meal) => meal.recipe.isVegetarian)).toBe(true)
  })

  it('allows a meat dish for everyone else when eating separately', () => {
    const plan = planMeals([base()], [vegetarianMember], recipes, 1, {
      vegetarianMode: 'separate',
    })
    expect(plan.status).toBe('OK')
    expect(plan.separateDishes).toBe(true)
    expect(plan.vegetarianMembers).toContain('Linh')
  })
})

describe('inventory filters', () => {
  const item = (category: string) => ({ category }) as never

  it('groups vegetables, roots and fruit together', () => {
    expect(matchesFoodFilter(item('rau'), 'rau')).toBe(true)
    expect(matchesFoodFilter(item('cu'), 'rau')).toBe(true)
    expect(matchesFoodFilter(item('trai_cay'), 'rau')).toBe(true)
    expect(matchesFoodFilter(item('thit'), 'rau')).toBe(false)
  })

  it('separates meat from seafood', () => {
    expect(matchesFoodFilter(item('thit'), 'thit')).toBe(true)
    expect(matchesFoodFilter(item('hai_san'), 'thit')).toBe(false)
    expect(matchesFoodFilter(item('hai_san'), 'hai_san')).toBe(true)
  })

  it('shows everything on the all filter', () => {
    expect(matchesFoodFilter(item('gia_vi'), 'all')).toBe(true)
  })
})

describe('emergency rescue', () => {
  const urgent = (over: Partial<Record<string, unknown>> = {}) => ({
    name: 'Hành lá',
    category: 'rau',
    qty: 4,
    unit: 'nhánh',
    dExp: 0.5,
    opened: false,
    correctCompartment: true,
    nearEthylene: false,
    ...over,
  })

  it('only suggests dishes that use food expiring within a day', () => {
    const meals = rescueMeals(
      [urgent(), urgent({ name: 'Trứng gà', category: 'trung', qty: 8, unit: 'quả', dExp: 5 })],
      [],
      recipes,
    )
    expect(meals.length).toBeGreaterThan(0)
    expect(meals.every((meal) => meal.rescued.some((line) => line.includes('Hành lá')))).toBe(true)
  })

  it('returns nothing when no food is about to spoil', () => {
    const meals = rescueMeals(
      [urgent({ dExp: 6 })],
      [],
      recipes,
    )
    expect(meals).toHaveLength(0)
  })
})

describe('planning a future day', () => {
  it('skips food that will spoil before the planned day', () => {
    const inventory = [
      { name: 'Hành lá', category: 'rau', qty: 4, unit: 'nhánh', dExp: 0.5, opened: false, correctCompartment: true, nearEthylene: false },
      { name: 'Trứng gà', category: 'trung', qty: 8, unit: 'quả', dExp: 6, opened: false, correctCompartment: true, nearEthylene: false },
      { name: 'Cà chua', category: 'rau', qty: 3, unit: 'quả', dExp: 6, opened: false, correctCompartment: true, nearEthylene: false },
    ]
    const tonight = planMeals(inventory, [], recipes, 1, { skipDays: 0 })
    const tomorrow = planMeals(inventory, [], recipes, 1, { skipDays: 1 })
    expect(tonight.schedule[0].available).toContain('Hành lá')
    expect(tomorrow.schedule[0].available).not.toContain('Hành lá')
    expect(tomorrow.schedule[0].available).toContain('Trứng gà')
  })
})
