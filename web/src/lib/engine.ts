import type { Ingredient, InventoryItem, Member, PlanMeal, PlanResult, Recipe } from '../types'
import { normalizeName, sameFood } from './normalize'

export const USDA_OPENED_DAYS: Record<string, number> = {
  sua: 7,
  thit: 2,
  rau: 3,
  trung: 5,
  hai_san: 1.5,
  dau_phu: 2,
  com: 2,
  cu: 7,
  trai_cay: 4,
  do_kho: 180,
  gia_vi: 365,
  khac: 3,
}

const HEALTH_FACTORS: Record<string, number> = {
  gout: 0.3,
  tieu_duong: 0.4,
}

const SHOPPING_PENALTY = 2
export const MEAL_TIME_STEP = 0.5
const QUANTITY_CAP = 2

const NON_VEG_KEYWORDS = new Set([
  'thit',
  'thit heo',
  'thit ba chi',
  'thit bo',
  'thit ga',
  'ca',
  'ca thu',
  'ca loc',
  'ca hoi',
  'tom',
  'cua',
  'muc',
  'hai san',
  'nuoc mam',
])

const ALLERGEN_ALIASES: Record<string, string[]> = {
  tom: ['tom su', 'tom the', 'tom kho', 'tom rim', 'tom chien', 'hai san'],
  ca: ['ca thu', 'ca loc', 'ca hoi', 'ca basa', 'ca ngu', 'ca tre', 'ca chinh', 'hai san'],
  trung: ['trung ga', 'trung vit', 'trung cut'],
  sua: ['sua tuoi', 'sua chua', 'sua dac', 'pho mai', 'cream'],
  'dau phong': ['dau phong rang', 'dau phong'],
  gluten: [
    'bot mi',
    'mi',
    'banh mi',
    'bun',
    'pho',
    'mien',
    'yen mach',
    'lua mi',
    'lua mach',
    'bia',
    'banh quy',
    'banh bao',
    'banh ngot',
    'ngu coc',
    'mi ong',
    'pizza',
  ],
  'hai san': ['tom', 'tom su', 'tom the', 'ca', 'ca thu', 'ca loc', 'ca hoi', 'ca basa', 'muc', 'cua', 'ngheu'],
}

export interface EngineItem {
  name: string
  category: string
  qty: number
  unit: string
  dExp: number
  opened: boolean
  correctCompartment: boolean
  nearEthylene: boolean
  /** Đơn giá ước lượng theo đơn vị của món, dùng để tính thiệt hại. */
  unitPrice?: number
}

export interface SafeRefusal {
  status: 'SAFE_REFUSAL'
  reason: string
  suggestion: string
}

export function daysUntil(iso: string, now = new Date()): number {
  return (new Date(iso).getTime() - now.getTime()) / 86_400_000
}

export interface PlanOptions {
  /** Ngưỡng "dùng trước" tính bằng ngày. */
  urgentDays?: number
  /** Tắt thì khí ethylene không rút ngắn hạn. */
  ethylene?: boolean
  /** Chỉ gợi ý món không thiếu nguyên liệu. */
  onlyCookable?: boolean
  /** 'separate': người ăn chay ăn món riêng, cả nhà vẫn được món mặn. */
  vegetarianMode?: 'family' | 'separate'
  /** Bỏ qua bao nhiêu ngày trước khi lên thực đơn: 0 = tối nay, 1 = ngày mai. */
  skipDays?: number
}

export function toEngineItems(
  inventory: InventoryItem[],
  options: PlanOptions = {},
): EngineItem[] {
  const ethylene = options.ethylene ?? true
  return inventory.map((item) => ({
    name: item.name,
    category: item.category,
    qty: item.qty,
    unit: item.unit,
    dExp: daysUntil(item.expiresAt),
    opened: item.opened,
    correctCompartment: item.correctCompartment,
    nearEthylene: ethylene ? item.nearEthylene : false,
    unitPrice: item.unitPrice,
  }))
}

function hasAnyKeyword(text: string, keywords: Set<string>): boolean {
  return [...keywords].some((word) => sameFood(text, word))
}

function isNonVegName(name: string): boolean {
  return [...NON_VEG_KEYWORDS].some((word) => sameFood(name, word))
}

export function isRecipeVegetarian(recipe: Recipe): boolean {
  if (typeof recipe.isVegetarian === 'boolean') return recipe.isVegetarian
  return !recipe.req.some((item) => hasAnyKeyword(item.name, NON_VEG_KEYWORDS))
}

export function matchesAllergen(
  ingredientName: string,
  allergen: string,
  category?: string,
): boolean {
  const ingredient = normalizeName(ingredientName)
  const target = normalizeName(allergen)
  if (!ingredient || !target) return false

  if (target === 'hai san' && category === 'hai_san') return true

  if (ingredient === target) return true
  const aliases = ALLERGEN_ALIASES[target] ?? []
  return aliases.some((alias) => {
    if (ingredient === alias) return true
    if (ingredient.startsWith(`${alias} `)) return true
    if (ingredient.endsWith(` ${alias}`)) return true
    return ingredient.includes(` ${alias} `)
  })
}

export function familyAllergens(members: Member[]): string[] {
  const values = new Set<string>()
  for (const member of members) {
    for (const allergen of member.allergens) {
      const normalized = normalizeName(allergen)
      if (normalized) values.add(normalized)
    }
  }
  return [...values]
}

export function requiresVegetarian(members: Member[]): boolean {
  return members.some((member) =>
    [...member.diet].some((diet) =>
      ['chay', 'an chay', 'vegetarian'].includes(normalizeName(diet)),
    ),
  )
}

export function effectiveExpiry(item: EngineItem, tCurr = 0): number {
  const baseRemaining = item.dExp - tCurr
  const kTemp = item.correctCompartment ? 1 : 0.2
  const kEth = item.nearEthylene ? 0.5 : 1
  const category = normalizeName(item.category)
  const openedDays = USDA_OPENED_DAYS[category] ?? 3

  if (item.opened) {
    return Math.min(baseRemaining, openedDays * kTemp * kEth)
  }
  return baseRemaining * kTemp * kEth
}

export function urgency(days: number): number {
  return 1 / (Math.max(0, days) + 0.1)
}

/**
 * Món số lượng lớn (1 kg thịt, 2 chén cơm) phải được đẩy lên trước,
 * nếu không thuật toán chỉ chọn rau củ nhỏ có hạn gần.
 */
function quantityFactor(qty: number): number {
  return 1 + Math.min(QUANTITY_CAP, Math.log10(1 + Math.max(0, qty)))
}

function extractReq(recipe: Recipe): Array<Ingredient & { norm: string }> {
  return recipe.req.map((item) => ({
    name: item.name,
    amount: Number(item.amount ?? 1),
    unit: item.unit ?? '',
    norm: normalizeName(item.name),
  }))
}

export function filterAllergens(
  recipes: Recipe[],
  members: Member[],
  options: PlanOptions = {},
): Recipe[] | SafeRefusal {
  const allergens = familyAllergens(members)
  // Ăn riêng: món chay tách riêng nên cả nhà không bị ép ăn chay.
  const vegetarianOnly = requiresVegetarian(members) && options.vegetarianMode !== 'separate'

  const feasible = recipes.filter((recipe) => {
    const req = extractReq(recipe)
    const conflicts = req.some((item) => {
      const allergen = allergens.find((value) => matchesAllergen(item.name, value))
      return Boolean(allergen)
    })
    if (conflicts) return false
    if (vegetarianOnly && !isRecipeVegetarian(recipe)) return false
    return true
  })

  if (feasible.length > 0) return feasible

  const constraints: string[] = []
  if (allergens.length > 0) constraints.push(`dị ứng: ${members.flatMap((m) => m.allergens).join(', ')}`)
  if (vegetarianOnly) constraints.push('chế độ ăn: chay')
  const detail = constraints.length > 0 ? constraints.join('; ') : 'ràng buộc hiện tại'

  return {
    status: 'SAFE_REFUSAL',
    reason: `Không có công thức nào thỏa mãn ràng buộc an toàn (${detail}) với danh sách công thức hiện có.`,
    suggestion: 'Điều chỉnh ràng buộc dị ứng hoặc chế độ ăn, hoặc bổ sung thêm công thức phù hợp.',
  }
}

export function scoreRecipe(
  recipe: Recipe,
  availableWeights: Record<string, number>,
  members: Member[],
): { score: number; available: string[]; missing: string[] } {
  const req = extractReq(recipe)
  const available: string[] = []
  const missing: string[] = []
  let sumAvailable = 0

  for (const item of req) {
    if (availableWeights[item.norm] !== undefined) {
      available.push(item.name)
      sumAvailable += availableWeights[item.norm]
    } else {
      missing.push(item.name)
    }
  }

  let healthFactor = 1
  const risks = new Set(recipe.riskTags.map(normalizeName))
  for (const member of members) {
    for (const condition of member.healthRisks) {
      const normalized = normalizeName(condition)
      if (risks.has(normalized) && HEALTH_FACTORS[normalized] !== undefined) {
        healthFactor *= HEALTH_FACTORS[normalized]
      }
    }
  }

  return {
    score: (sumAvailable - SHOPPING_PENALTY * missing.length) * healthFactor,
    available,
    missing,
  }
}

function safeOptionalIngredients(recipe: Recipe, members: Member[]): string[] {
  const allergens = familyAllergens(members)
  const vegetarianOnly = requiresVegetarian(members)
  return recipe.opt
    .filter((item) => {
      if (allergens.some((allergen) => matchesAllergen(item.name, allergen))) return false
      if (vegetarianOnly && hasAnyKeyword(item.name, NON_VEG_KEYWORDS)) return false
      return true
    })
    .map((item) => item.name)
}

export function planMeals(
  items: EngineItem[],
  members: Member[],
  recipes: Recipe[],
  T = 3,
  options: PlanOptions = {},
): PlanResult {
  const urgentDays = options.urgentDays ?? 3
  const skipDays = Math.max(0, Math.floor(options.skipDays ?? 0))
  const vegetarianMembers = members
    .filter((member) =>
      [...member.diet].some((diet) =>
        ['chay', 'an chay', 'vegetarian'].includes(normalizeName(diet)),
      ),
    )
    .map((member) => member.name)
  const separateDishes = options.vegetarianMode === 'separate' && vegetarianMembers.length > 0

  const feasible = filterAllergens(recipes, members, options)
  const blockedCount = recipes.length - (Array.isArray(feasible) ? feasible.length : 0)

  if (!Array.isArray(feasible)) {
    return {
      ...feasible,
      schedule: [],
      shoppingList: [],
      expiryAlerts: [],
      unused: [],
      blockedCount,
      vegetarianMembers,
      separateDishes,
    }
  }

  const inventory = items.map((item) => ({ ...item }))
  const schedule: PlanMeal[] = []
  const shopping = new Map<string, { name: string; amount: number; unit: string }>()
  const usedRecipeIds = new Set<string>()
  const usedKeys = new Set<string>()

  for (let step = skipDays; step < skipDays + T; step += 1) {
    const tCurr = step * MEAL_TIME_STEP
    const availableWeights: Record<string, number> = {}
    const effectiveDaysByKey: Record<string, number> = {}

    for (const item of inventory) {
      if (item.qty <= 0) continue
      const effective = effectiveExpiry(item, tCurr)
      // Món đã quá hạn không được đưa vào gợi ý, cũng không được tính là "cứu được".
      if (effective <= 0) continue
      const key = normalizeName(item.name)
      effectiveDaysByKey[key] = Math.round(effective * 100) / 100
      const weight = urgency(effective) * quantityFactor(item.qty)
      availableWeights[key] = Math.max(availableWeights[key] ?? 0, weight)
    }

    // Tủ trống: không gợi ý món phải mua toàn bộ nguyên liệu.
    if (Object.keys(availableWeights).length === 0) break

    let candidates = feasible.filter((recipe) => !usedRecipeIds.has(recipe.id))
    if (candidates.length === 0) candidates = feasible

    let scored = candidates.map((recipe) => {
      const result = scoreRecipe(recipe, availableWeights, members)
      return { recipe, ...result }
    })

    // "Chỉ món nấu được ngay": bỏ món còn thiếu nguyên liệu, trừ khi không còn lựa chọn.
    if (options.onlyCookable) {
      const cookable = scored.filter((entry) => entry.missing.length === 0)
      if (cookable.length > 0) scored = cookable
    }

    if (scored.length === 0) break

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length
      return a.recipe.prepTimeMin - b.recipe.prepTimeMin
    })

    const best = scored[0]
    const reqMap = new Map(extractReq(best.recipe).map((item) => [item.norm, item]))
    const rescuedEntries: Array<{ text: string; days: number }> = []

    for (const name of best.available) {
      const key = normalizeName(name)
      const req = reqMap.get(key)
      const amount = req?.amount ?? 1
      const effectiveDays = effectiveDaysByKey[key]
      usedKeys.add(key)
      rescuedEntries.push({
        text: `${name} (còn ${Math.max(0, Math.ceil(effectiveDays))} ngày)`,
        days: effectiveDays,
      })

      const target = inventory.find((item) => item.qty > 0 && sameFood(item.name, name))
      if (target) {
        target.qty = Math.max(0, Math.round((target.qty - amount) * 100) / 100)
      }
    }

    rescuedEntries.sort((a, b) => a.days - b.days)

    for (const name of best.missing) {
      const req = reqMap.get(normalizeName(name))
      const key = normalizeName(name)
      const current = shopping.get(key)
      if (current) {
        current.amount += req?.amount ?? 1
      } else {
        shopping.set(key, { name, amount: req?.amount ?? 1, unit: req?.unit ?? '' })
      }
    }

    schedule.push({
      recipe: best.recipe,
      score: Math.round(best.score * 1000) / 1000,
      available: best.available,
      missing: best.missing,
      rescued: rescuedEntries.map((entry) => entry.text),
      optional: safeOptionalIngredients(best.recipe, members),
    })

    usedRecipeIds.add(best.recipe.id)
  }

  const allergens = familyAllergens(members)
  const vegetarianOnly = requiresVegetarian(members)

  const expiryAlerts: string[] = []
  const unused: PlanResult['unused'] = []
  const tEnd = (skipDays + T) * MEAL_TIME_STEP

  for (const item of inventory) {
    if (item.qty <= 0) continue
    const remaining = effectiveExpiry(item, tEnd)
    if (remaining <= 0) continue

    if (remaining <= 1) {
      expiryAlerts.push(
        `${item.name} còn ${Math.max(0, Math.round(remaining * 10) / 10)} ngày sau chu kỳ ${T} bữa.`,
      )
    }

    const key = normalizeName(item.name)
    if (remaining <= urgentDays && !usedKeys.has(key)) {
      const allergen = allergens.find((value) => matchesAllergen(item.name, value, item.category))
      const reason = allergen
        ? `dị ứng ${allergen}`
        : vegetarianOnly && isNonVegName(item.name)
          ? 'hồ sơ ăn chay'
          : 'chưa có món phù hợp'
      unused.push({
        name: item.name,
        days: Math.max(0, Math.ceil(remaining)),
        qty: item.qty,
        unit: item.unit,
        reason,
      })
    }
  }

  unused.sort((a, b) => a.days - b.days)

  return {
    status: 'OK',
    schedule,
    shoppingList: [...shopping.values()],
    expiryAlerts,
    unused,
    blockedCount,
    vegetarianMembers,
    separateDishes,
  }
}

export function effectiveDaysForInventory(item: InventoryItem, now = new Date()): number {
  return effectiveExpiry(
    {
      name: item.name,
      category: item.category,
      qty: item.qty,
      unit: item.unit,
      dExp: daysUntil(item.expiresAt, now),
      opened: item.opened,
      correctCompartment: item.correctCompartment,
      nearEthylene: item.nearEthylene,
    },
    0,
  )
}

/**
 * "Cứu đồ khẩn cấp": chỉ gợi ý món dùng được đồ sắp hỏng trong 24 giờ tới.
 * Trả về tối đa 3 món, món cứu nhiều đồ gấp nhất xếp trước.
 */
export function rescueMeals(
  items: EngineItem[],
  members: Member[],
  recipes: Recipe[],
): PlanMeal[] {
  const feasible = filterAllergens(recipes, members, { vegetarianMode: 'separate' })
  if (!Array.isArray(feasible)) return []

  const urgentKeys = new Set(
    items
      .filter((item) => item.qty > 0 && effectiveExpiry(item, 0) > 0 && effectiveExpiry(item, 0) <= 1)
      .map((item) => normalizeName(item.name)),
  )
  if (urgentKeys.size === 0) return []

  const available: Record<string, number> = {}
  for (const item of items) {
    if (item.qty <= 0) continue
    const days = effectiveExpiry(item, 0)
    if (days <= 0) continue
    available[normalizeName(item.name)] = urgency(days) * quantityFactor(item.qty)
  }

  const meals: PlanMeal[] = []
  for (const recipe of feasible) {
    const req = extractReq(recipe)
    const saved = req.filter((entry) => urgentKeys.has(entry.norm))
    if (saved.length === 0) continue

    const found = req.filter((entry) => available[entry.norm] !== undefined)
    const missing = req.filter((entry) => available[entry.norm] === undefined)
    if (found.length === 0) continue

    meals.push({
      recipe,
      score: saved.length * 10 - missing.length,
      available: found.map((entry) => entry.name),
      missing: missing.map((entry) => entry.name),
      rescued: saved.map((entry) => {
        const item = items.find((candidate) => normalizeName(candidate.name) === entry.norm)
        const days = item ? Math.max(0, Math.ceil(effectiveExpiry(item, 0))) : 0
        return `${entry.name} (còn ${days} ngày)`
      }),
      optional: safeOptionalIngredients(recipe, members),
    })
  }

  return meals.sort((a, b) => b.score - a.score || a.recipe.prepTimeMin - b.recipe.prepTimeMin).slice(0, 3)
}
