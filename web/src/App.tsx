import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  AppState,
  ChatAction,
  ChatMessage,
  InventoryItem,
  Member,
  ParsedFood,
  PlanMeal,
  ShoppingItem,
} from './types'
import { recipes } from './data/recipes'
import { createSeedState, DEFAULT_SETTINGS, expiryFromDays } from './data/seed'
import { inferFood } from './data/shelfLife'
import { answerChat } from './lib/chat'
import {
  effectiveDaysForInventory,
  matchesAllergen,
  planMeals,
  rescueMeals,
  toEngineItems,
} from './lib/engine'
import { detectEatOut, itemSpoilageProb, monteCarloPlan } from './lib/stochastic'
import { formatDays, formatQty, isExpired } from './lib/format'
import {
  applyPartialUse,
  autoOpensOnUse,
  deleteCountsAsWaste,
  itemFromParsed,
  mergeInventory,
  round2,
} from './lib/items'
import { normalizeName, sameFood } from './lib/normalize'
import { parseQuickAdd } from './lib/parse'
import { clearState, loadState, saveState } from './lib/storage'
import { purchaseItem } from './lib/shopping'
import { TopBar } from './components/TopBar'
import { QuickAdd } from './components/QuickAdd'
import { ExpiryTray } from './components/ExpiryTray'
import { Inventory } from './components/Inventory'
import { RecipePanel } from './components/RecipePanel'
import { RecipeModal } from './components/RecipeModal'
import { ChatPanel } from './components/ChatPanel'
import { ItemModal } from './components/ItemModal'
import { ConsumeModal } from './components/ConsumeModal'
import { MemberModal } from './components/MemberModal'
import { ProfileDrawer } from './components/ProfileDrawer'
import { ShoppingDrawer } from './components/ShoppingDrawer'
import { StatsDrawer } from './components/StatsDrawer'
import { SettingsDrawer } from './components/SettingsDrawer'
import { SideSheet } from './components/SideSheet'
import { ReceiptModal } from './components/ReceiptModal'
import { ConfirmDialog } from './components/ConfirmDialog'
import { Toast, type ToastValue } from './components/Toast'
import { Icon } from './components/Icon'

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Chào bạn. Mình đọc tủ, gợi ý món an toàn cho cả nhà và nhắc mua đúng thứ còn thiếu. Bạn muốn bắt đầu từ đâu?',
  actions: [
    { type: 'scroll', target: 'inventory', label: 'Xem tủ' },
    { type: 'scroll', target: 'recipes', label: 'Xem món gợi ý' },
  ],
}

type Drawer = 'profile' | 'shopping' | 'stats' | 'settings' | null

interface ConfirmConfig {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'default'
  onConfirm: () => void
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [query, setQuery] = useState('')
  const [itemModal, setItemModal] = useState<{
    mode: 'add' | 'edit'
    item?: InventoryItem
    parsed?: ParsedFood
  } | null>(null)
  const [consumeItem, setConsumeItem] = useState<InventoryItem | null>(null)
  const [rescueOpen, setRescueOpen] = useState(false)
  const [planDay, setPlanDay] = useState(0)
  const [skipToday, setSkipToday] = useState(false)
  const [selectedMeal, setSelectedMeal] = useState<PlanMeal | null>(null)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [drawer, setDrawer] = useState<Drawer>(null)
  const [memberModal, setMemberModal] = useState<{ member?: Member } | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME])
  const [toast, setToast] = useState<ToastValue | null>(null)
  const [listening, setListening] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmConfig | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const voiceRef = useRef<{ stop: () => void } | null>(null)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
      voiceRef.current?.stop()
    }
  }, [])

  const settings = state.settings
  const engineItems = useMemo(
    () => toEngineItems(state.inventory, { ethylene: settings.ethylene }),
    [settings.ethylene, state.inventory],
  )

  const greedyPlan = useMemo(
    () =>
      planMeals(engineItems, state.household.members, recipes, settings.planMeals, {
        urgentDays: settings.urgentDays,
        onlyCookable: settings.onlyCookable,
        ethylene: settings.ethylene,
        vegetarianMode: settings.vegetarianMode,
        skipDays: planDay,
      }),
    [engineItems, planDay, settings, state.household.members],
  )

  const monteAll = useMemo(
    () =>
      monteCarloPlan(engineItems, state.household.members, recipes, {
        limit: 12,
        skipToday,
        vegetarianMode: settings.vegetarianMode,
        seed: 42,
      }),
    [engineItems, settings.vegetarianMode, skipToday, state.household.members],
  )

  const monteSchedule = useMemo(
    () => monteAll.slice(0, settings.planMeals),
    [monteAll, settings.planMeals],
  )

  const plan = useMemo(
    () =>
      settings.algorithm === 'greedy'
        ? greedyPlan
        : { ...greedyPlan, schedule: monteSchedule },
    [greedyPlan, monteSchedule, settings.algorithm],
  )

  // Cảnh báo đỏ trên tủ dùng rủi ro 24 giờ, vì đó là mốc còn kịp trở tay.
  const spoilage = useMemo(
    () => itemSpoilageProb(engineItems, 1, { skipToday }),
    [engineItems, skipToday],
  )

  const comparison = useMemo(() => {
    const monteTop = monteAll[0]
    const greedyTop = greedyPlan.status === 'OK' ? greedyPlan.schedule[0] : undefined
    if (!monteTop || !greedyTop) return null
    const greedyScored = monteAll.find((meal) => meal.recipe.id === greedyTop.recipe.id)
    return {
      monte: { name: monteTop.recipe.name, waste: monteTop.expectedWaste },
      greedy: { name: greedyTop.recipe.name, waste: greedyScored?.expectedWaste },
      same: monteTop.recipe.id === greedyTop.recipe.id,
    }
  }, [greedyPlan, monteAll])

  const rescue = useMemo(
    () => rescueMeals(engineItems, state.household.members, recipes),
    [engineItems, state.household.members],
  )

  const activeItems = state.inventory.filter((item) => item.qty > 0)
  const urgentCount = activeItems.filter((item) => {
    const days = effectiveDaysForInventory(item)
    return days >= 0 && days <= settings.urgentDays
  }).length
  const expiredCount = activeItems.filter((item) => effectiveDaysForInventory(item) < 0).length
  const allergens = useMemo(
    () => [...new Set(state.household.members.flatMap((member) => member.allergens))],
    [state.household.members],
  )
  const dietNotes = useMemo(() => {
    const notes: string[] = []
    const vegetarians = state.household.members.filter((member) =>
      member.diet.some((diet) => ['chay', 'ăn chay', 'vegetarian'].includes(diet.toLowerCase())),
    )
    if (vegetarians.length > 0) {
      notes.push(
        `${vegetarians.map((member) => member.name).join(', ')} ăn chay${
          settings.vegetarianMode === 'separate' ? ' riêng' : ''
        }`,
      )
    }
    const conditions: Record<string, string> = {
      gout: 'gout',
      'tiểu đường': 'tiểu đường',
      'huyết áp': 'huyết áp',
    }
    for (const member of state.household.members) {
      for (const risk of member.healthRisks) {
        const label = conditions[risk.toLowerCase()] ?? risk
        notes.push(`${member.name} ${label}`)
      }
    }
    return notes
  }, [settings.vegetarianMode, state.household.members])
  const shoppingOpen = state.shopping.filter((item) => !item.checked)
  const usedCount =
    state.mealLog.reduce((sum, entry) => sum + entry.usedCount, 0) +
    state.usageLog.filter((entry) => entry.reason === 'used').length
  const wastedCount = state.usageLog.filter((entry) => entry.reason === 'wasted').length
  const trackedCount = usedCount + wastedCount
  const savedRate = trackedCount > 0 ? Math.round((usedCount / trackedCount) * 100) : 100

  function notify(value: Omit<ToastValue, 'id'>) {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ ...value, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 4600)
  }

  function scrollToSection(id: 'inventory' | 'recipes') {
    setDrawer(null)
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function goHome() {
    setDrawer(null)
    setChatOpen(false)
    setItemModal(null)
    setConsumeItem(null)
    setSelectedMeal(null)
    setReceiptOpen(false)
    setMemberModal(null)
    setConfirm(null)
    setQuery('')
    setResetKey((value) => value + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openAddManual() {
    setItemModal({ mode: 'add' })
  }

  function handleQuickSubmit() {
    const raw = query.trim()
    if (!raw) {
      document.getElementById('quick-add-input')?.focus()
      notify({
        title: 'Nhập tên món trước',
        detail: 'Ví dụ “2 chai sữa tươi” hoặc “1 kg thịt ba chỉ”.',
        tone: 'warning',
        icon: 'search',
      })
      return
    }

    const parsed = parseQuickAdd(raw)
    if (!parsed.name || parsed.name.length < 2) {
      notify({
        title: 'Chưa nhận ra tên món',
        detail: 'Thử lại theo dạng “2 chai sữa tươi”.',
        tone: 'warning',
        icon: 'alert',
      })
      return
    }

    setItemModal({ mode: 'add', parsed })
    setQuery('')
  }

  function toggleEatOut() {
    const next = !skipToday
    setSkipToday(next)
    notify(
      next
        ? {
            title: 'Đã bỏ qua bữa tối nay',
            detail: 'Kế hoạch dồn sang ngày mai, rủi ro hỏng đã tính lại.',
            tone: 'success',
            icon: 'check',
          }
        : {
            title: 'Đã bật lại bữa tối nay',
            detail: 'ChefGuard gợi ý món cho tối nay như bình thường.',
            tone: 'success',
            icon: 'check',
          },
    )
  }

  function handleVoice() {
    if (listening) {
      voiceRef.current?.stop()
      return
    }

    const speechWindow = window as typeof window & {
      SpeechRecognition?: new () => any
      webkitSpeechRecognition?: new () => any
    }
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      notify({
        title: 'Trình duyệt chưa hỗ trợ giọng nói',
        detail: 'Bạn vẫn có thể gõ hoặc quét hóa đơn.',
        tone: 'warning',
        icon: 'mic',
      })
      return
    }

    const recognition = new Recognition()
    recognition.lang = 'vi-VN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => {
      setListening(false)
      notify({
        title: 'Chưa nghe được',
        detail: 'Thử lại hoặc gõ tên món.',
        tone: 'warning',
        icon: 'mic',
      })
    }
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? ''
      setListening(false)
      if (!transcript) return

      // Ý định "hôm nay đi ăn ngoài": dời kế hoạch sang ngày mai.
      if (detectEatOut(transcript)) {
        setSkipToday(true)
        notify({
          title: 'Hôm nay ăn ngoài',
          detail: 'Đã bỏ qua bữa tối nay và tính lại rủi ro hỏng cho ngày mai.',
          tone: 'success',
          icon: 'check',
        })
        return
      }

      setQuery(transcript)
    }

    voiceRef.current = recognition
    recognition.start()
  }

  function saveItem(item: InventoryItem) {
    const mode = itemModal?.mode ?? 'add'
    setState((prev) => ({
      ...prev,
      inventory:
        mode === 'edit'
          ? prev.inventory.map((current) => (current.id === item.id ? item : current))
          : mergeInventory(prev.inventory, item),
    }))
    setItemModal(null)
    notify({
      title: mode === 'edit' ? 'Đã lưu thay đổi' : 'Đã thêm vào tủ',
      detail: `${formatQty(item.qty)} ${item.unit} ${item.name}`,
      tone: 'success',
      icon: mode === 'edit' ? 'check' : 'plus',
    })
  }

  function askDelete(item: InventoryItem) {
    const asWaste = deleteCountsAsWaste(isExpired(item))
    setConfirm({
      title: `Xóa ${item.name}?`,
      message: asWaste
        ? 'Món này đã hết hạn nên sẽ được ghi vào thống kê bỏ hỏng.'
        : 'Món này sẽ bị xóa khỏi tủ. Nếu chỉ dùng một phần, chọn “Dùng” thay vì xóa.',
      confirmLabel: 'Xóa khỏi tủ',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          inventory: prev.inventory.filter((current) => current.id !== item.id),
          usageLog: asWaste
            ? [
                {
                  id: makeId('usage'),
                  date: new Date().toISOString(),
                  itemName: item.name,
                  qty: item.qty,
                  unit: item.unit,
                  reason: 'wasted' as const,
                },
                ...prev.usageLog,
              ]
            : prev.usageLog,
          wasteLog: asWaste
            ? [
                {
                  id: makeId('waste'),
                  date: new Date().toISOString(),
                  itemName: item.name,
                  qty: item.qty,
                  unit: item.unit,
                },
                ...prev.wasteLog,
              ]
            : prev.wasteLog,
        }))
        setConfirm(null)
        setItemModal(null)
        notify({ title: 'Đã xóa khỏi tủ', detail: item.name, icon: 'trash' })
      },
    })
  }

  function askClearAll() {
    const count = state.inventory.filter((item) => item.qty > 0).length
    setConfirm({
      title: 'Xóa tất cả thực phẩm?',
      message: `${count} món sẽ bị xóa khỏi tủ. Hồ sơ gia đình và danh sách mua vẫn giữ nguyên.`,
      confirmLabel: 'Xóa tất cả',
      onConfirm: () => {
        setState((prev) => ({ ...prev, inventory: [] }))
        setConfirm(null)
        notify({ title: 'Đã xóa toàn bộ tủ', detail: `${count} món`, icon: 'trash' })
      },
    })
  }

  function wasteItem(item: InventoryItem) {
    const date = new Date().toISOString()
    const qty = round2(item.qty)
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((current) => current.id !== item.id),
      wasteLog: [
        { id: makeId('waste'), date, itemName: item.name, qty, unit: item.unit },
        ...prev.wasteLog,
      ],
      usageLog: [
        {
          id: makeId('usage'),
          date,
          itemName: item.name,
          qty,
          unit: item.unit,
          reason: 'wasted' as const,
        },
        ...prev.usageLog,
      ],
    }))
    setItemModal(null)
    notify({
      title: 'Đã ghi nhận bỏ hỏng',
      detail: `${item.name} · ${formatQty(qty)} ${item.unit}`,
      tone: 'warning',
      icon: 'trash',
    })
  }

  function confirmConsume(item: InventoryItem, qty: number, wasted: boolean, opened: boolean) {
    const date = new Date().toISOString()
    const amount = wasted ? item.qty : Math.min(item.qty, qty)
    // Chai, hộp, lon: dùng là tính luôn đã mở nắp.
    const willOpen = opened || (!wasted && autoOpensOnUse(item))

    setState((prev) => {
      let inventory: InventoryItem[]
      if (wasted) {
        inventory = prev.inventory.filter((current) => current.id !== item.id)
      } else {
        const updated = applyPartialUse(item, amount, willOpen)
        inventory =
          updated.qty <= 0
            ? prev.inventory.filter((current) => current.id !== item.id)
            : prev.inventory.map((current) => (current.id === item.id ? updated : current))
      }

      const usage = {
        id: makeId('usage'),
        date,
        itemName: item.name,
        qty: round2(amount),
        unit: item.unit,
        reason: (wasted ? 'wasted' : 'used') as 'used' | 'wasted',
      }

      return {
        ...prev,
        inventory,
        usageLog: [usage, ...prev.usageLog],
        wasteLog: wasted
          ? [
              {
                id: makeId('waste'),
                date,
                itemName: item.name,
                qty: round2(amount),
                unit: item.unit,
              },
              ...prev.wasteLog,
            ]
          : prev.wasteLog,
      }
    })

    setConsumeItem(null)
    if (wasted) {
      notify({
        title: 'Đã ghi nhận bỏ hỏng',
        detail: `${item.name} · ${formatQty(amount)} ${item.unit}`,
        tone: 'warning',
        icon: 'trash',
      })
      return
    }

    const updated = applyPartialUse(item, amount, willOpen)
    const daysAfter = effectiveDaysForInventory(updated)
    notify({
      title: updated.qty <= 0 ? 'Đã dùng hết' : 'Đã cập nhật tủ',
      detail:
        updated.qty <= 0
          ? `${item.name} đã được xóa khỏi tủ`
          : `Còn ${formatQty(updated.qty)} ${item.unit} · ${formatDays(daysAfter)}${
              willOpen && !item.opened ? ' · đã tính hạn theo ngày mở' : ''
            }`,
      tone: 'success',
      icon: 'check',
    })
  }

  function cookMeal(meal: PlanMeal) {
    const next = state.inventory.map((item) => ({ ...item }))
    const deductions: Array<{ name: string; qty: number; unit: string }> = []

    for (const requirement of meal.recipe.req) {
      const target = next.find((item) => item.qty > 0 && sameFood(item.name, requirement.name))
      if (!target) continue
      const amount = Math.min(target.qty, requirement.amount)
      target.qty = round2(target.qty - amount)
      deductions.push({ name: target.name, qty: amount, unit: target.unit })
    }

    setState((prev) => ({
      ...prev,
      inventory: next.filter((item) => item.qty > 0),
      mealLog: [
        {
          id: makeId('meal'),
          date: new Date().toISOString(),
          recipeId: meal.recipe.id,
          recipeName: meal.recipe.name,
          usedCount: deductions.length,
          rescued: meal.rescued,
          wastedCount: 0,
        },
        ...prev.mealLog,
      ],
    }))
    setSelectedMeal(null)
    notify({
      title: `Đã nấu ${meal.recipe.name}`,
      detail:
        deductions.length > 0
          ? `Đã trừ ${deductions.length} nguyên liệu khỏi tủ.`
          : 'Không có nguyên liệu nào trong tủ được trừ.',
      tone: 'success',
      icon: 'bowl',
    })
  }

  function addMissingToShopping(meal: PlanMeal) {
    setState((prev) => {
      let shopping = [...prev.shopping]
      for (const name of meal.missing) {
        const requirement = meal.recipe.req.find((item) => item.name === name)
        const existing = shopping.find((item) => !item.checked && sameFood(item.name, name))
        if (existing) {
          shopping = shopping.map((item) =>
            item.id === existing.id
              ? { ...item, amount: round2(item.amount + (requirement?.amount ?? 1)) }
              : item,
          )
        } else {
          shopping = [
            {
              id: makeId('shop'),
              name,
              amount: requirement?.amount ?? 1,
              unit: requirement?.unit ?? 'phần',
              checked: false,
              source: 'plan' as const,
            },
            ...shopping,
          ]
        }
      }
      return { ...prev, shopping }
    })
    // Đóng thẻ công thức trước, nếu không nó nằm trên danh sách mua.
    setSelectedMeal(null)
    setDrawer('shopping')
    notify({
      title: 'Đã thêm vào danh sách mua',
      detail: meal.missing.join(', '),
      icon: 'cart',
    })
  }

  function removeShopping(item: ShoppingItem) {
    setState((prev) => ({
      ...prev,
      shopping: prev.shopping.filter((current) => current.id !== item.id),
    }))
  }

  function addShopping(name: string, amount: number, unit: string) {
    setState((prev) => ({
      ...prev,
      shopping: [
        {
          id: makeId('shop'),
          name,
          amount,
          unit,
          checked: false,
          source: 'manual',
        },
        ...prev.shopping,
      ],
    }))
    notify({ title: 'Đã thêm vào danh sách mua', detail: name, icon: 'cart' })
  }

  function buyShopping(item: ShoppingItem) {
    const purchase = purchaseItem(state.shopping, item, makeId('inv'))
    setState((prev) => ({
      ...prev,
      inventory: mergeInventory(prev.inventory, purchase.incoming),
      shopping: purchase.shopping,
    }))
    notify({
      title: 'Đã mua và cất vào tủ',
      detail: `${formatQty(item.amount)} ${item.unit} ${item.name}`,
      tone: 'success',
      icon: 'check',
    })
  }

  function clearCheckedShopping() {
    setState((prev) => ({
      ...prev,
      shopping: prev.shopping.filter((item) => !item.checked),
    }))
  }

  function addParsedItems(items: ParsedFood[]) {
    setState((prev) => {
      let inventory = [...prev.inventory]
      items.forEach((parsed, index) => {
        inventory = mergeInventory(inventory, itemFromParsed(parsed, index))
      })
      return { ...prev, inventory }
    })
    setReceiptOpen(false)
    notify({
      title: `Đã thêm ${items.length} món`,
      detail: items.map((item) => item.name).join(', '),
      tone: 'success',
      icon: 'scan',
    })
  }

  function updateHousehold(next: AppState['household']) {
    setState((prev) => ({ ...prev, household: next }))
  }

  function saveMember(member: Member) {
    setState((prev) => {
      const exists = prev.household.members.some((current) => current.id === member.id)
      return {
        ...prev,
        household: {
          ...prev.household,
          members: exists
            ? prev.household.members.map((current) => (current.id === member.id ? member : current))
            : [...prev.household.members, member],
        },
      }
    })
    setMemberModal(null)
    notify({
      title: memberModal?.member ? 'Đã lưu hồ sơ' : 'Đã thêm thành viên',
      detail: member.name,
      tone: 'success',
      icon: 'user',
    })
  }

  function askDeleteMember(member: Member) {
    if (state.household.members.length <= 1) {
      notify({
        title: 'Cần ít nhất một thành viên',
        detail: 'Thêm người khác trước khi xóa.',
        tone: 'warning',
        icon: 'alert',
      })
      return
    }
    setConfirm({
      title: `Xóa hồ sơ ${member.name}?`,
      message: 'Dị ứng và chế độ ăn của người này sẽ không còn được áp dụng khi gợi ý món.',
      confirmLabel: 'Xóa hồ sơ',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          household: {
            ...prev.household,
            members: prev.household.members.filter((current) => current.id !== member.id),
          },
        }))
        setConfirm(null)
        setMemberModal(null)
        notify({ title: 'Đã xóa thành viên', detail: member.name, icon: 'trash' })
      },
    })
  }

  function askResetData() {
    setConfirm({
      title: 'Đặt lại toàn bộ dữ liệu?',
      message: 'Tủ, hồ sơ, danh sách mua và thống kê sẽ trở về dữ liệu ban đầu.',
      confirmLabel: 'Đặt lại',
      onConfirm: () => {
        clearState()
        setState(createSeedState())
        setMessages([WELCOME])
        setDrawer(null)
        setConfirm(null)
        notify({ title: 'Đã đặt lại dữ liệu', icon: 'refresh' })
      },
    })
  }

  function updateSettings(next: AppState['settings']) {
    setState((prev) => ({ ...prev, settings: next }))
    notify({ title: 'Đã lưu cài đặt', icon: 'check' })
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `chefguard-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    notify({ title: 'Đã xuất dữ liệu', detail: 'Tệp JSON tải về máy', icon: 'book' })
  }

  function importData(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState
        if (!parsed || !Array.isArray(parsed.inventory)) {
          throw new Error('Tệp không đúng định dạng ChefGuard.')
        }
        setState({
          ...createSeedState(),
          ...parsed,
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        })
        setDrawer(null)
        notify({ title: 'Đã nhập dữ liệu', detail: file.name, tone: 'success', icon: 'check' })
      } catch (cause) {
        notify({
          title: 'Không đọc được tệp',
          detail: cause instanceof Error ? cause.message : 'Tệp JSON không hợp lệ.',
          tone: 'warning',
          icon: 'alert',
        })
      }
    }
    reader.readAsText(file)
  }

  function sendChat(text: string) {
    const clean = text.trim()
    if (!clean) return
    const userMessage: ChatMessage = {
      id: makeId('chat'),
      role: 'user',
      text: clean,
    }
    const reply = answerChat(clean, state, plan)
    setMessages((prev) => [
      ...prev,
      userMessage,
      {
        id: makeId('chat'),
        role: 'assistant',
        text: reply.text,
        actions: reply.actions,
      },
    ])
    setChatOpen(true)
  }

  function handleChatAction(action: ChatAction) {
    if (action.type === 'scroll' && action.target) {
      if (action.target === 'shopping') {
        setDrawer('shopping')
      } else {
        scrollToSection(action.target)
      }
      setChatOpen(false)
      return
    }
    if (action.type === 'drawer' && action.drawer) {
      setDrawer(action.drawer)
      setChatOpen(false)
      return
    }
    if (action.type === 'recipe' && action.recipeId && plan.status === 'OK') {
      const meal = plan.schedule.find((entry) => entry.recipe.id === action.recipeId)
      if (meal) {
        setSelectedMeal(meal)
        setChatOpen(false)
      }
      return
    }
    if (action.type === 'add' && action.item) {
      setItemModal({ mode: 'add', parsed: action.item })
      setChatOpen(false)
    }
  }

  const featuredMeal = plan.status === 'OK' ? plan.schedule[0] : undefined

  return (
    <div className={`app ${chatOpen ? 'chat-open' : ''}`}>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <div className="shell">
        <TopBar
          household={state.household}
          shoppingCount={shoppingOpen.length}
          onHome={goHome}
          onOpenShopping={() => setDrawer('shopping')}
          onOpenChat={() => setChatOpen((value) => !value)}
          chatOpen={chatOpen}
          onOpenProfile={() => setDrawer('profile')}
          onOpenStats={() => setDrawer('stats')}
          onOpenSettings={() => setDrawer('settings')}
        />

        <main>
          <section className="intro">
            <h1>Tủ nhà hôm nay</h1>
            <div className="intro-side">
              <button
                className="intro-banner count-banner"
                type="button"
                onClick={() => scrollToSection('inventory')}
              >
                <span className="banner-number">{activeItems.length}</span>
                <span className="banner-copy">
                  <strong>món trong tủ</strong>
                </span>
                <Icon name="arrow" size={22} />
              </button>

              <button
                className={`intro-banner allergy-pill ${allergens.length > 0 ? 'active' : ''}`}
                type="button"
                onClick={() => setDrawer('profile')}
              >
                <span className="allergy-icon">
                  <Icon name="shield" size={30} />
                </span>
                <span className="banner-copy">
                  <strong>An toàn gia đình</strong>
                  <span>
                    {allergens.length === 0
                      ? 'Chưa khai báo dị ứng'
                      : `Đang tránh ${allergens.join(', ')}`}
                  </span>
                  {dietNotes.length > 0 ? (
                    <span className="banner-notes">{dietNotes.join(' · ')}</span>
                  ) : null}
                </span>
              </button>
            </div>
          </section>

          <QuickAdd
            value={query}
            onChange={setQuery}
            onSubmit={handleQuickSubmit}
            onVoice={handleVoice}
            onScan={() => setReceiptOpen(true)}
            listening={listening}
            skipToday={skipToday}
            onEatOut={toggleEatOut}
          />

          <ExpiryTray
            inventory={state.inventory}
            meal={featuredMeal}
            urgentDays={settings.urgentDays}
            onOpenRecipe={setSelectedMeal}
            onRescue={() => setRescueOpen(true)}
          />

          {rescueOpen ? (
            <section className="rescue-panel" aria-label="Cứu đồ khẩn cấp">
              <div className="rescue-head">
                <div>
                  <p className="eyebrow">Trong 24 giờ tới</p>
                  <h2>Cứu trước khi bỏ phí</h2>
                  <p>
                    {rescue.length > 0
                      ? `${rescue.length} món dùng được đồ sắp hỏng.`
                      : 'Chưa có món nào dùng được đồ sắp hỏng.'}
                  </p>
                </div>
                <button
                  className="modal-close inline rescue-close"
                  type="button"
                  onClick={() => setRescueOpen(false)}
                  aria-label="Đóng"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <div className="rescue-list">
                {rescue.map((meal) => (
                  <button
                    className="rescue-item"
                    key={meal.recipe.id}
                    type="button"
                    onClick={() => {
                      setRescueOpen(false)
                      setSelectedMeal(meal)
                    }}
                  >
                    <img src={meal.recipe.image} alt="" />
                    <span className="rescue-copy">
                      <strong>{meal.recipe.name}</strong>
                      <span>{meal.recipe.prepTimeMin} phút · {meal.rescued.join(', ')}</span>
                    </span>
                    <Icon name="arrow" size={18} />
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <div className="plan-days">
            <span className="plan-days-label">Lên thực đơn cho</span>
            {['Tối nay', 'Ngày mai', 'Ngày kia'].map((label, index) => (
              <button
                key={label}
                type="button"
                className={planDay === index ? 'selected' : ''}
                aria-pressed={planDay === index}
                onClick={() => setPlanDay(index)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="main-grid">
            <Inventory
              key={resetKey}
              inventory={state.inventory}
              onConsume={setConsumeItem}
              onEdit={(item) => setItemModal({ mode: 'edit', item })}
              onDelete={askDelete}
              onAdd={openAddManual}
              onClearAll={askClearAll}
              spoilage={spoilage}
            />
            <RecipePanel
              plan={plan}
              onOpenRecipe={setSelectedMeal}
              onCook={cookMeal}
              onAddMissing={addMissingToShopping}
              comparison={settings.algorithm === 'monte' ? comparison : null}
              skipToday={skipToday}
            />
          </div>

          <section className="day-summary" aria-label="Tổng kết hôm nay">
            <div className="summary-card summary-todo">
              <div className="summary-head">
                <span className="summary-icon amber">
                  <Icon name="clock" size={18} />
                </span>
                <div>
                  <strong>Hôm nay nên làm gì</strong>
                  <small>
                    {urgentCount === 0
                      ? 'Không có món nào gấp'
                      : `${urgentCount} món nên dùng trong ${settings.urgentDays} ngày`}
                  </small>
                </div>
              </div>
              <ul className="summary-list">
                {plan.status === 'OK' && plan.schedule[0] ? (
                  <li>
                    <span>Nấu</span>
                    <strong>{plan.schedule[0].recipe.name}</strong>
                    <em>{plan.schedule[0].recipe.prepTimeMin} phút</em>
                  </li>
                ) : (
                  <li>
                    <span>Nấu</span>
                    <strong>Chưa có gợi ý</strong>
                    <em>thêm món vào tủ</em>
                  </li>
                )}
                {expiredCount > 0 ? (
                  <li>
                    <span>Dọn</span>
                    <strong>{expiredCount} món đã hết hạn</strong>
                    <em>không dùng để nấu</em>
                  </li>
                ) : null}
                {shoppingOpen.length > 0 ? (
                  <li>
                    <span>Mua</span>
                    <strong>{shoppingOpen.length} món còn thiếu</strong>
                    <em>{shoppingOpen.slice(0, 2).map((item) => item.name).join(', ')}</em>
                  </li>
                ) : null}
              </ul>
              <div className="summary-actions">
                <button className="summary-button" type="button" onClick={() => setDrawer('stats')}>
                  Xem tuần này
                  <Icon name="arrow" size={14} />
                </button>
                {expiredCount > 0 ? (
                  <button
                    className="summary-link"
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('expired')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    Dọn món hỏng
                  </button>
                ) : null}
              </div>
            </div>

            <div className="summary-card summary-numbers">
              <div className="summary-head">
                <span className="summary-icon green">
                  <Icon name="leaf" size={18} />
                </span>
                <div>
                  <strong>Tuần này</strong>
                  <small>Tính từ lúc bạn bắt đầu dùng</small>
                </div>
              </div>
              <div className="summary-stats">
                <div>
                  <strong>{state.mealLog.length}</strong>
                  <span>bữa đã nấu</span>
                </div>
                <div>
                  <strong>{usedCount}</strong>
                  <span>nguyên liệu đã dùng</span>
                </div>
                <div>
                  <strong>{savedRate}%</strong>
                  <span>tỷ lệ tận dụng</span>
                </div>
              </div>
              <div className="summary-bar" aria-hidden="true">
                <span style={{ width: `${savedRate}%` }} />
              </div>
            </div>
          </section>
        </main>
      </div>

      <button
        className={`chat-fab ${chatOpen ? 'open' : ''}`}
        type="button"
        onClick={() => setChatOpen((value) => !value)}
        aria-label="Mở ChefGuard"
        aria-expanded={chatOpen}
        title="Hỏi ChefGuard"
      >
        <span className="fab-mark">✳</span>
        <span>Hỏi ChefGuard</span>
      </button>

      {chatOpen ? <div className="chat-backdrop" onClick={() => setChatOpen(false)} /> : null}

      <ChatPanel
        open={chatOpen}
        messages={messages}
        onClose={() => setChatOpen(false)}
        onSend={sendChat}
        onAction={handleChatAction}
      />

      <SideSheet
        open={drawer === 'profile'}
        title="Hồ sơ gia đình"
        eyebrow="ChefGuard đang bảo vệ"
        onClose={() => setDrawer(null)}
        footer={
          <button className="reset-button" type="button" onClick={askResetData}>
            <Icon name="refresh" size={14} />
            Đặt lại dữ liệu
          </button>
        }
      >
        <ProfileDrawer
          household={state.household}
          onUpdate={updateHousehold}
          onAddMember={() => setMemberModal({})}
          onEditMember={(member) => setMemberModal({ member })}
          onDeleteMember={askDeleteMember}
        />
      </SideSheet>

      <SideSheet
        open={drawer === 'shopping'}
        title="Danh sách mua"
        eyebrow={`${shoppingOpen.length} món cần mua`}
        onClose={() => setDrawer(null)}
      >
        <ShoppingDrawer
          items={state.shopping}
          cooksPerMonth={state.household.cooksPerMonth}
          onRemove={removeShopping}
          onAdd={addShopping}
          onBuy={buyShopping}
          onClearChecked={clearCheckedShopping}
        />
      </SideSheet>

      <SideSheet
        open={drawer === 'stats'}
        title="Thống kê bếp"
        eyebrow="Chống lãng phí"
        onClose={() => setDrawer(null)}
      >
        <StatsDrawer mealLog={state.mealLog} usageLog={state.usageLog} />
      </SideSheet>

      {itemModal ? (
        <ItemModal
          key={`${itemModal.mode}-${itemModal.item?.id ?? itemModal.parsed?.name ?? 'new'}`}
          mode={itemModal.mode}
          initial={itemModal.item}
          parsed={itemModal.parsed}
          members={state.household.members}
          onClose={() => setItemModal(null)}
          onSave={saveItem}
          onDelete={askDelete}
          onWaste={wasteItem}
        />
      ) : null}

      {consumeItem ? (
        <ConsumeModal
          item={consumeItem}
          onClose={() => setConsumeItem(null)}
          onConfirm={confirmConsume}
        />
      ) : null}

      {selectedMeal ? (
        <RecipeModal
          meal={selectedMeal}
          onClose={() => setSelectedMeal(null)}
          onCook={cookMeal}
          onAddMissing={addMissingToShopping}
        />
      ) : null}

      {receiptOpen ? (
        <ReceiptModal
          ocr={{
            provider: settings.ocrProvider,
            ocrSpaceKey: settings.ocrSpaceKey,
          }}
          onClose={() => setReceiptOpen(false)}
          onAdd={addParsedItems}
        />
      ) : null}

      {memberModal ? (
        <MemberModal
          member={memberModal.member}
          onClose={() => setMemberModal(null)}
          onSave={saveMember}
        />
      ) : null}

      <SideSheet
        open={drawer === 'settings'}
        title="Cài đặt"
        eyebrow="Cách ChefGuard tính toán"
        onClose={() => setDrawer(null)}
      >
        <SettingsDrawer
          settings={settings}
          onUpdate={updateSettings}
          onExport={exportData}
          onImport={importData}
          onReset={askResetData}
        />
      </SideSheet>

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone ?? 'danger'}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      ) : null}

      {toast ? <Toast toast={toast} onClose={() => setToast(null)} /> : null}
    </div>
  )
}
