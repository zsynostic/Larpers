import type { AppState, ChatAction, ParsedFood, PlanResult } from '../types'
import { effectiveDaysForInventory } from './engine'
import { formatDays, formatQty } from './format'
import { normalizeName } from './normalize'
import { parseQuickAdd } from './parse'

export interface ChatReply {
  text: string
  actions: ChatAction[]
}

function inventoryLines(state: AppState): string {
  const items = [...state.inventory]
    .filter((item) => item.qty > 0)
    .sort((a, b) => effectiveDaysForInventory(a) - effectiveDaysForInventory(b))
    .slice(0, 6)

  if (items.length === 0) return 'Tủ đang trống.'
  return items
    .map((item) => {
      const days = effectiveDaysForInventory(item)
      return `• ${item.name}: ${formatQty(item.qty)} ${item.unit} · ${formatDays(days).toLocaleLowerCase('vi-VN')}`
    })
    .join('\n')
}

function shoppingLines(state: AppState): string {
  const items = state.shopping.filter((item) => !item.checked)
  if (items.length === 0) return 'Danh sách mua đang trống.'
  return items
    .map((item) => `• ${item.name}: ${formatQty(item.amount)} ${item.unit}${item.note ? ` · ${item.note}` : ''}`)
    .join('\n')
}

function allergyLine(state: AppState): string {
  const allergens = [...new Set(state.household.members.flatMap((member) => member.allergens))]
  if (allergens.length === 0) return 'Chưa khai báo dị ứng nào.'
  return `Đang bảo vệ: ${allergens.join(', ')}.`
}


/** Từ đệm trong câu hỏi tự nhiên: "tủ còn cà chua không?" -> "ca chua". */
const QUESTION_FILLERS = [
  'trong tu',
  'tu lanh',
  'nha minh',
  'con khong',
  'con ko',
  'khong con',
  'co khong',
  'con gi',
  'het chua',
  'con',
  'co',
  'khong',
  'ko',
  'bao nhieu',
  'may',
  'nao',
  'gi',
  'the',
  'nhi',
  'a',
  'tu',
]

function stripFillers(key: string): string {
  let out = ` ${key} `
  for (const filler of QUESTION_FILLERS) {
    out = out.split(` ${filler} `).join(' ')
  }
  return out.replace(/\s+/g, ' ').trim()
}

/** Tìm món người dùng nhắc tới, kể cả khi câu hỏi có từ đệm. */
function findFood(
  raw: string,
  inventory: AppState['inventory'],
): { item: AppState['inventory'][number] | null; asked: string; display: string } {
  const key = normalizeName(raw)
  const direct = inventory.find((item) => item.qty > 0 && normalizeName(item.name).includes(key))
  if (direct) return { item: direct, asked: key, display: direct.name }

  // Khớp tên món dài nhất xuất hiện trong câu: "tu con ca chua khong" chứa "ca chua".
  let best: AppState['inventory'][number] | null = null
  let bestLength = 0
  for (const item of inventory) {
    if (item.qty <= 0) continue
    const name = normalizeName(item.name)
    if (name.length < 2) continue
    if (` ${key} `.includes(` ${name} `) && name.length > bestLength) {
      best = item
      bestLength = name.length
    }
  }

  const stripped = stripFillers(key)
  if (!best && stripped.length >= 2) {
    for (const item of inventory) {
      if (item.qty <= 0) continue
      const name = normalizeName(item.name)
      if (name.length < 2) continue
      if (stripped === name || stripped.includes(name) || name.includes(stripped)) {
        if (name.length > bestLength) {
          best = item
          bestLength = name.length
        }
      }
    }
  }

  return { item: best, asked: stripped, display: displayFoodName(raw) }
}

/** Bỏ từ đệm để hiển thị lại tên món cho dễ đọc: "có cá hồi không?" -> "cá hồi". */
function displayFoodName(raw: string): string {
  return raw
    .replace(/[?!.]+$/g, '')
    .replace(/^(tủ|trong tủ|nhà mình)\s*(còn|là)?\s*/i, '')
    .replace(/^(có|còn)\s*/i, '')
    .replace(/\s*(không|ko|chưa|nhỉ|thế|nào|à)$/i, '')
    .trim()
}

export function answerChat(query: string, state: AppState, plan: PlanResult): ChatReply {
  const raw = query.trim()
  const key = normalizeName(raw)

  if (!raw) {
    return { text: 'Bạn muốn hỏi gì về tủ nhà mình?', actions: [] }
  }

  if (/^(xin chao|chao|hello|hi)\b/.test(key) && key.length < 24) {
    return {
      text: 'Chào bạn. Mình có thể xem tủ, gợi ý món, tính danh sách mua hoặc thêm thực phẩm.',
      actions: [
        { type: 'scroll', target: 'inventory', label: 'Xem tủ' },
        { type: 'scroll', target: 'recipes', label: 'Xem món gợi ý' },
      ],
    }
  }

  if (/^(them|mua|nhap|cat|bo)\b/.test(key) || /^(\d|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|nua)\b/.test(key)) {
    const parsed = parseQuickAdd(raw)
    if (parsed.name && parsed.name.length > 1) {
      return {
        text: `Mình nhận diện: ${formatQty(parsed.qty)} ${parsed.unit} ${parsed.name}, hạn ${parsed.daysLeft} ngày. Kiểm tra lại rồi thêm vào tủ.`,
        actions: [{ type: 'add', item: parsed, label: 'Kiểm tra và thêm' }],
      }
    }
  }

  if (/(trong tu|tu lanh|con gi|co gi|ton kho)/.test(key)) {
    return {
      text: `Tủ nhà đang có ${state.inventory.filter((item) => item.qty > 0).length} món.\n${inventoryLines(state)}`,
      actions: [
        { type: 'scroll', target: 'inventory', label: 'Mở danh sách tủ' },
        { type: 'drawer', drawer: 'shopping', label: 'Xem cần mua gì' },
      ],
    }
  }

  if (/(nau gi|an gi|thuc don|mon gi|goi y|toi nay|bua toi|bua trua)/.test(key)) {
    if (plan.status === 'SAFE_REFUSAL') {
      return {
        text: `Chưa thể gợi ý món an toàn. ${plan.reason ?? ''}`,
        actions: [{ type: 'drawer', drawer: 'profile', label: 'Xem hồ sơ gia đình' }],
      }
    }
    const top = plan.schedule.slice(0, 3)
    if (top.length === 0) {
      return {
        text: 'Chưa đủ dữ liệu để gợi ý món. Thêm vài nguyên liệu rồi hỏi lại nhé.',
        actions: [{ type: 'scroll', target: 'inventory', label: 'Xem tủ' }],
      }
    }
    const lines = top.map(
      (meal, index) =>
        `${index + 1}. ${meal.recipe.name} · ${meal.recipe.prepTimeMin} phút${meal.missing.length > 0 ? ` · cần mua ${meal.missing.join(', ')}` : ' · đủ nguyên liệu'}`,
    )
    return {
      text: `Gợi ý cho bữa tới:\n${lines.join('\n')}`,
      actions: [
        { type: 'recipe', recipeId: top[0].recipe.id, label: `Xem ${top[0].recipe.name}` },
        { type: 'scroll', target: 'recipes', label: 'Xem tất cả gợi ý' },
      ],
    }
  }

  if (/(mua gi|di cho|danh sach mua|can mua|thieu gi)/.test(key)) {
    return {
      text: shoppingLines(state),
      actions: [
        { type: 'drawer', drawer: 'shopping', label: 'Mở danh sách mua' },
        { type: 'scroll', target: 'inventory', label: 'Đối chiếu tủ' },
      ],
    }
  }

  if (/(di ung|ho so|thanh vien|gia dinh|an chay|tieu duong|gout)/.test(key)) {
    const names = state.household.members.map((member) => member.name).join(', ')
    return {
      text: `${state.household.name} có ${state.household.members.length} người: ${names}.\n${allergyLine(state)}`,
      actions: [{ type: 'drawer', drawer: 'profile', label: 'Mở hồ sơ' }],
    }
  }

  if (/(thong ke|da nau|tiet kiem|lang phi|bo hong)/.test(key)) {
    const meals = state.mealLog.length
    const used = state.mealLog.reduce((sum, entry) => sum + entry.usedCount, 0)
    const wasted = state.wasteLog.length
    return {
      text: `Đã ghi nhận ${meals} bữa nấu, ${used} nguyên liệu được dùng và ${wasted} món bỏ hỏng.`,
      actions: [{ type: 'drawer', drawer: 'stats', label: 'Xem thống kê' }],
    }
  }

  const { item: food, asked, display } = findFood(raw, state.inventory)
  if (!food && asked.length >= 2 && /^(con|co|khong|tu)\b|\b(khong|ko|chua)$/.test(key)) {
    return {
      text: `Tủ nhà không còn ${display}. Bạn có muốn thêm vào danh sách mua không?`,
      actions: [
        { type: 'drawer', drawer: 'shopping', label: 'Mở danh sách mua' },
        { type: 'scroll', target: 'inventory', label: 'Xem tủ' },
      ],
    }
  }
  if (food && asked.length >= 2) {    const days = effectiveDaysForInventory(food)
    return {
      text: `${food.name} còn ${formatQty(food.qty)} ${food.unit}, ${formatDays(days).toLocaleLowerCase('vi-VN')}.${food.opened ? ' Đã mở nắp nên hạn được tính lại.' : ''}`,
      actions: [
        { type: 'scroll', target: 'inventory', label: 'Xem trong tủ' },
        { type: 'scroll', target: 'recipes', label: 'Tìm món dùng nguyên liệu này' },
      ],
    }
  }

  return {
    text: 'Mình chưa hiểu câu này. Bạn có thể hỏi “trong tủ còn gì”, “tối nay nấu gì”, “cần mua gì” hoặc nhập “thêm 2 quả cà chua hạn 5 ngày”.',
    actions: [
      { type: 'scroll', target: 'inventory', label: 'Xem tủ' },
      { type: 'scroll', target: 'recipes', label: 'Xem món' },
    ],
  }
}
