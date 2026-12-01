export type Compartment = 'cooler' | 'freezer' | 'pantry'

export type FoodCategory =
  | 'rau'
  | 'cu'
  | 'trung'
  | 'sua'
  | 'thit'
  | 'hai_san'
  | 'dau_phu'
  | 'com'
  | 'gia_vi'
  | 'do_kho'
  | 'trai_cay'
  | 'khac'

export interface InventoryItem {
  id: string
  name: string
  category: FoodCategory
  qty: number
  unit: string
  expiresAt: string
  opened: boolean
  correctCompartment: boolean
  nearEthylene: boolean
  /** Bật khi có chuối, táo cùng ngăn: dùng cho mô hình rủi ro hỏng. */
  ethyleneRisk?: boolean
  compartment: Compartment
  note?: string
  addedAt: string
  /** Đơn giá ước lượng theo đơn vị của món, tính bằng đồng. */
  unitPrice?: number
}

export interface Member {
  id: string
  name: string
  allergens: string[]
  diet: string[]
  healthRisks: string[]
}

export interface Household {
  name: string
  members: Member[]
  cooksPerMonth: number
}

export interface Ingredient {
  name: string
  amount: number
  unit: string
}

export interface Recipe {
  id: string
  name: string
  prepTimeMin: number
  isVegetarian: boolean
  riskTags: string[]
  req: Ingredient[]
  opt: Ingredient[]
  steps: string[]
  image: string
  description: string
}

export interface ShoppingItem {
  id: string
  name: string
  amount: number
  unit: string
  checked: boolean
  source: 'plan' | 'manual' | 'staple'
  note?: string
}

export interface MealLog {
  id: string
  date: string
  recipeId: string
  recipeName: string
  usedCount: number
  rescued: string[]
  wastedCount: number
}

export interface WasteLog {
  id: string
  date: string
  itemName: string
  qty: number
  unit: string
}

export interface UsageLog {
  id: string
  date: string
  itemName: string
  qty: number
  unit: string
  reason: 'used' | 'wasted'
}

export interface Settings {
  /** Số ngày còn lại được coi là "dùng trước". */
  urgentDays: number
  /** Số bữa ChefGuard gợi ý mỗi lần. */
  planMeals: number
  /** Bật cảnh báo khí ethylene khi để chuối, táo gần rau củ. */
  ethylene: boolean
  /** Chỉ gợi ý món đủ nguyên liệu, không gợi ý món phải đi chợ. */
  onlyCookable: boolean
  /** Cách xếp hạng món: Monte Carlo hoặc tham lam cũ. */
  algorithm: 'monte' | 'greedy'
  /** Người ăn chay ăn chung cả nhà hay ăn món riêng. */
  vegetarianMode: 'family' | 'separate'
  /** Dịch vụ đọc hoá đơn. */
  ocrProvider: 'ocrspace' | 'veryfi'
  /** Khoá OCR.space riêng, để trống thì dùng key demo. */
  ocrSpaceKey?: string
}

export interface AppState {
  version: number
  household: Household
  settings: Settings
  inventory: InventoryItem[]
  shopping: ShoppingItem[]
  mealLog: MealLog[]
  wasteLog: WasteLog[]
  usageLog: UsageLog[]
}

export interface PlanMeal {
  recipe: Recipe
  score: number
  available: string[]
  missing: string[]
  rescued: string[]
  optional: string[]
  /** Thiệt hại kỳ vọng nếu nấu món này (đồng), do Monte Carlo tính. */
  expectedWaste?: number
  /** Xác suất còn đồ bỏ hỏng trong 3 ngày tới (%). */
  riskProb?: number
}

export interface PlanResult {
  status: 'OK' | 'SAFE_REFUSAL'
  schedule: PlanMeal[]
  shoppingList: Array<{ name: string; amount: number; unit: string }>
  expiryAlerts: string[]
  unused: Array<{ name: string; days: number; qty: number; unit: string; reason: string }>
  blockedCount: number
  /** Thành viên ăn chay, để giao diện nhắc món riêng. */
  vegetarianMembers?: string[]
  /** Đang ở chế độ ăn riêng: món chay tách khỏi mâm chung. */
  separateDishes?: boolean
  reason?: string
  suggestion?: string
}

export interface ParsedFood {
  name: string
  qty: number
  unit: string
  category: FoodCategory
  compartment: Compartment
  expiresAt: string
  opened: boolean
  nearEthylene: boolean
  correctCompartment: boolean
  note?: string
  daysLeft: number
}

export interface ChatAction {
  type: 'scroll' | 'recipe' | 'add' | 'drawer'
  label: string
  target?: 'inventory' | 'recipes' | 'shopping'
  recipeId?: string
  drawer?: 'profile' | 'shopping' | 'stats'
  item?: ParsedFood
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  actions?: ChatAction[]
}
