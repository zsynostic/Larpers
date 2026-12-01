import type { Member, PlanMeal, Recipe } from '../types'
import { estimateUnitPrice } from '../data/prices'
import { effectiveExpiry, filterAllergens, type EngineItem } from './engine'
import { normalizeName, sameFood } from './normalize'

/**
 * Hạn dùng thực tế là biến ngẫu nhiên: nguyên liệu nguyên vẹn ít rủi ro,
 * còn đã mở nắp hoặc nằm gần chuối/táo thì hỏng sớm hơn dự kiến.
 */
export function sigmaFor(item: EngineItem): number {
  return item.opened || item.nearEthylene ? 0.8 : 0.3
}

/** Biến đổi Box–Muller: biến hai số đều trong (0,1) thành một số chuẩn tắc. */
export function gaussian(rng: () => number): number {
  let u = 0
  let v = 0
  while (u === 0) u = rng()
  while (v === 0) v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export function sampleDays(mu: number, sigma: number, rng: () => number): number {
  return Math.max(0, Math.round(mu + sigma * gaussian(rng)))
}

/** PRNG có hạt giống để bản demo và test chạy lại ra cùng kết quả. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Xấp xỉ hàm phân phối chuẩn (Abramowitz–Stegun), đủ chính xác cho xác suất hỏng. */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + 0.3275911 * x)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x)
  return 0.5 * (1 + sign * y)
}

export interface SpoilageOptions {
  skipToday?: boolean
}

/**
 * Xác suất từng món bị hỏng trong `horizonDays` ngày tới.
 * Trả về khoá là tên đã bỏ dấu để giao diện dễ tra.
 */
export function itemSpoilageProb(
  items: EngineItem[],
  horizonDays = 3,
  options: SpoilageOptions = {},
): Record<string, number> {
  const result: Record<string, number> = {}
  for (const item of items) {
    if (item.qty <= 0) continue
    const mu = Math.max(0, effectiveExpiry(item, 0) - (options.skipToday ? 1 : 0))
    const sigma = Math.max(0.15, sigmaFor(item))
    // Hiệu chỉnh liên tục vì hạn dùng được làm tròn thành số nguyên ngày.
    const prob = normalCdf((horizonDays + 0.5 - mu) / sigma)
    result[normalizeName(item.name)] = Math.min(1, Math.max(0, prob))
  }
  return result
}

export interface ScoredMeal extends PlanMeal {
  /** Thiệt hại kỳ vọng nếu nấu món này, tính bằng đồng. */
  expectedWaste: number
  /** Xác suất còn đồ bị bỏ hỏng trong 3 ngày tới, tính bằng %. */
  riskProb: number
}

export interface MonteCarloOptions {
  runs?: number
  horizonDays?: number
  /** Xác suất cả nhà đi ăn ngoài mỗi tối. */
  pEatOut?: number
  /** Hôm nay đã ăn ngoài: không trừ kho, nhưng mọi món mất một ngày hạn. */
  skipToday?: boolean
  limit?: number
  /** Có hạt giống thì kết quả lặp lại được; bỏ trống thì dùng Math.random. */
  seed?: number
  vegetarianMode?: 'family' | 'separate'
}

interface Requirement {
  name: string
  amount: number
}

function requirementsOf(recipe: Recipe): Requirement[] {
  return recipe.req.map((item) => ({
    name: item.name,
    amount: Number(item.amount ?? 1),
  }))
}

function availableNames(recipe: Recipe, items: EngineItem[]): string[] {
  return recipe.req
    .filter((req) => items.some((item) => item.qty > 0 && sameFood(item.name, req.name)))
    .map((req) => req.name)
}

interface SimulationResult {
  expectedWaste: number
  riskProb: number
}

function simulate(
  recipe: Recipe,
  items: EngineItem[],
  options: Required<Pick<MonteCarloOptions, 'runs' | 'horizonDays' | 'pEatOut' | 'skipToday'>>,
  rng: () => number,
): SimulationResult {
  const { runs, horizonDays, pEatOut, skipToday } = options
  const requirements = requirementsOf(recipe)
  const count = items.length

  const qtyStart = new Float64Array(count)
  const muStart = new Float64Array(count)
  const sigma = new Float64Array(count)
  const price = new Float64Array(count)
  // Chỉ tính thiệt hại cho nguyên liệu món này dùng: đó mới là thứ món này cứu.
  const relevant = new Uint8Array(count)

  for (let i = 0; i < count; i += 1) {
    const item = items[i]
    const req = requirements.find((entry) => sameFood(item.name, entry.name))
    let qty = item.qty
    if (!skipToday && req) qty = Math.max(0, qty - req.amount)
    qtyStart[i] = qty
    muStart[i] = Math.max(0, effectiveExpiry(item, 0) - (skipToday ? 1 : 0))
    sigma[i] = sigmaFor(item)
    price[i] = item.unitPrice ?? estimateUnitPrice(item.name, item.category, item.unit)
    relevant[i] = req ? 1 : 0
  }

  const qty = new Float64Array(count)
  const days = new Float64Array(count)

  let totalWaste = 0
  let riskCount = 0

  for (let run = 0; run < runs; run += 1) {
    for (let i = 0; i < count; i += 1) {
      qty[i] = qtyStart[i]
      days[i] = sampleDays(muStart[i], sigma[i], rng)
    }

    let runWaste = 0
    // Thiệt hại của riêng những món này dùng: dùng để tính rủi ro của chính món gợi ý.
    let runOwnWaste = 0
    for (let day = 0; day < horizonDays; day += 1) {
      const eatOut = rng() < pEatOut
      for (let i = 0; i < count; i += 1) {
        const current = qty[i]
        if (current <= 0) continue
        days[i] -= 1
        if (days[i] <= 0) {
          const loss = current * price[i]
          runWaste += loss
          if (relevant[i]) runOwnWaste += loss
          qty[i] = 0
          continue
        }
        // Tối còn nấu thì nhà dùng bớt một nửa phần sắp hỏng.
        if (!eatOut && days[i] === 1) qty[i] = current * 0.5
      }
    }

    totalWaste += runWaste
    if (runOwnWaste > 0) riskCount += 1
  }

  return {
    expectedWaste: totalWaste / runs,
    riskProb: (riskCount / runs) * 100,
  }
}

/**
 * Xếp món theo thiệt hại kỳ vọng thấp nhất (Monte Carlo rollout).
 * Món nào vét được nguyên liệu đắt và sắp hỏng sẽ lên đầu.
 */
export function monteCarloPlan(
  items: EngineItem[],
  members: Member[],
  recipes: Recipe[],
  options: MonteCarloOptions = {},
): ScoredMeal[] {
  const feasible = filterAllergens(recipes, members, {
    vegetarianMode: options.vegetarianMode ?? 'family',
  })
  if (!Array.isArray(feasible)) return []

  const settings = {
    runs: Math.max(1, options.runs ?? 1000),
    horizonDays: Math.max(1, options.horizonDays ?? 3),
    pEatOut: Math.min(1, Math.max(0, options.pEatOut ?? 0.25)),
    skipToday: options.skipToday ?? false,
  }
  const limit = Math.max(1, options.limit ?? 3)
  const rng = options.seed === undefined ? Math.random : mulberry32(options.seed)

  const candidates = feasible
    .map((recipe) => ({ recipe, available: availableNames(recipe, items) }))
    .filter((candidate) => candidate.available.length > 0)
    .slice(0, 12)

  const scored: ScoredMeal[] = candidates.map(({ recipe, available }) => {
    const { expectedWaste, riskProb } = simulate(recipe, items, settings, rng)
    const missing = recipe.req
      .map((req) => req.name)
      .filter((name) => !available.some((entry) => sameFood(entry, name)))

    return {
      recipe,
      score: -expectedWaste,
      available,
      missing,
      rescued: available.map((name) => {
        const item = items.find((entry) => sameFood(entry.name, name))
        const days = item ? Math.max(0, Math.ceil(effectiveExpiry(item, 0))) : 0
        return `${name} (còn ${days} ngày)`
      }),
      optional: [],
      expectedWaste: Math.round(expectedWaste),
      riskProb: Math.round(riskProb * 10) / 10,
    }
  })

  return scored
    .sort(
      (a, b) =>
        a.expectedWaste - b.expectedWaste ||
        a.riskProb - b.riskProb ||
        a.missing.length - b.missing.length ||
        a.recipe.prepTimeMin - b.recipe.prepTimeMin,
    )
    .slice(0, limit)
}

/** Câu nói thể hiện tối nay cả nhà đi ăn ngoài, không nấu. */
const EAT_OUT_PHRASES = [
  'an ngoai',
  'di an',
  'ra ngoai an',
  'khong nau',
  'khong nau com',
  'an o ngoai',
]

export function detectEatOut(transcript: string): boolean {
  const key = normalizeName(transcript)
  if (!key) return false
  return EAT_OUT_PHRASES.some((phrase) => key.includes(phrase))
}
