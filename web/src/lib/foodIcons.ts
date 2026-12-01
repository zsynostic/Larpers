import type { FoodCategory } from '../types'
import { normalizeName } from './normalize'

/**
 * So khớp theo từ nguyên vẹn để tránh nhầm: "cà chua" không được khớp "cá".
 * exact: tên chuẩn hoá trùng khít.
 * prefix: tên bắt đầu bằng cụm này và cụm là trọn một từ.
 */
const EXACT: Record<string, string> = {
  ca: '/food/fish.png',
  'ca chua': '/food/tomato.png',
  'ca rot': '/food/carrot.png',
  'ca thu': '/food/fish.png',
  'ca loc': '/food/fish.png',
  'ca hoi': '/food/fish.png',
  'ca basa': '/food/fish.png',
  'ca ngu': '/food/fish.png',
  'ca tre': '/food/fish.png',
  'ca chinh': '/food/fish.png',
  tom: '/food/shrimp.png',
  'tom su': '/food/shrimp.png',
  'tom the': '/food/shrimp.png',
  cua: '/food/crab.png',
  muc: '/food/fish.png',
  'dau phu': '/food/tofu.svg',
  'tau hu': '/food/tofu.svg',
  'trung ga': '/food/egg.png',
  'trung vit': '/food/egg.png',
  'trung cut': '/food/egg.png',
  'sua tuoi': '/food/milk.png',
  'sua bo': '/food/milk.png',
  'sua chua': '/food/milk.png',
  'sua dac': '/food/milk.png',
  'thit ba chi': '/food/bacon.png',
  'thit heo': '/food/bacon.png',
  'thit bo': '/food/beef.png',
  'thit ga': '/food/chicken.png',
  'thit xay': '/food/beef.png',
  'dui ga': '/food/chicken.png',
  'canh ga': '/food/chicken.png',
  'uc ga': '/food/chicken.png',
  'hanh la': '/food/scallion.png',
  'hanh tay': '/food/onion.png',
  'hanh tim': '/food/onion.png',
  toi: '/food/garlic.png',
  gung: '/food/garlic.png',
  sa: '/food/scallion.png',
  'ngo ri': '/food/greens.png',
  'rau thom': '/food/greens.png',
  'rau cai xanh': '/food/greens.png',
  'cai xanh': '/food/greens.png',
  'xa lach': '/food/greens.png',
  'rau muong': '/food/greens.png',
  'bap cai': '/food/greens.png',
  'sup lo': '/food/broccoli.png',
  'bong cai': '/food/broccoli.png',
  'dua leo': '/food/cucumber.png',
  'bi do': '/food/carrot.png',
  ot: '/food/pepper.png',
  nam: '/food/mushroom.png',
  'khoai tay': '/food/potato.png',
  'bap ngot': '/food/corn.png',
  bap: '/food/corn.png',
  'com nguoi': '/food/rice.png',
  com: '/food/rice.png',
  gao: '/food/rice.png',
  chuoi: '/food/banana.png',
  tao: '/food/apple.png',
  xoai: '/food/mango.png',
  'dua hau': '/food/watermelon.png',
  nho: '/food/grapes.png',
  chanh: '/food/lemon.png',
  dua: '/food/coconut.png',
  'mi goi': '/food/noodles.png',
  'mi tom': '/food/noodles.png',
  bun: '/food/noodles.png',
  pho: '/food/noodles.png',
  'banh mi': '/food/bread.png',
  'bot mi': '/food/bread.png',
  'pho mai': '/food/cheese.png',
  'dau hap': '/food/greens.png',
  'gia do': '/food/greens.png',
}

const PREFIX: Array<[string, string]> = [
  ['thit ba chi', '/food/bacon.png'],
  ['thit heo', '/food/bacon.png'],
  ['thit bo', '/food/beef.png'],
  ['thit ga', '/food/chicken.png'],
  ['dui ga', '/food/chicken.png'],
  ['uc ga', '/food/chicken.png'],
  ['canh ga', '/food/chicken.png'],
  ['ca thu', '/food/fish.png'],
  ['ca loc', '/food/fish.png'],
  ['ca hoi', '/food/fish.png'],
  ['ca basa', '/food/fish.png'],
  ['tom su', '/food/shrimp.png'],
  ['tom the', '/food/shrimp.png'],
  ['dau phu', '/food/tofu.svg'],
  ['trung ga', '/food/egg.png'],
  ['trung vit', '/food/egg.png'],
  ['sua tuoi', '/food/milk.png'],
  ['sua bo', '/food/milk.png'],
  ['sua chua', '/food/milk.png'],
  ['sua dac', '/food/milk.png'],
  ['sua hat', '/food/milk.png'],
  ['hanh la', '/food/scallion.png'],
  ['hanh tay', '/food/onion.png'],
  ['hanh tim', '/food/onion.png'],
  ['rau cai', '/food/greens.png'],
  ['cai xanh', '/food/greens.png'],
  ['xa lach', '/food/greens.png'],
  ['bap cai', '/food/greens.png'],
  ['sup lo', '/food/broccoli.png'],
  ['bong cai', '/food/broccoli.png'],
  ['dua leo', '/food/cucumber.png'],
  ['ca chua', '/food/tomato.png'],
  ['ca rot', '/food/carrot.png'],
  ['khoai tay', '/food/potato.png'],
  ['bap ngot', '/food/corn.png'],
  ['com nguoi', '/food/rice.png'],
  ['dua hau', '/food/watermelon.png'],
  ['mi goi', '/food/noodles.png'],
  ['mi tom', '/food/noodles.png'],
  ['banh mi', '/food/bread.png'],
  ['bot mi', '/food/bread.png'],
  ['pho mai', '/food/cheese.png'],
  ['gia do', '/food/greens.png'],
  ['ngo ri', '/food/greens.png'],
  ['rau thom', '/food/greens.png'],
  ['nam huong', '/food/mushroom.png'],
  ['nam kim', '/food/mushroom.png'],
  ['bi do', '/food/carrot.png'],
  ['ot chuong', '/food/pepper.png'],
]

const CATEGORY_FALLBACK: Record<FoodCategory, string> = {
  rau: '/food/greens.png',
  cu: '/food/carrot.png',
  trung: '/food/egg.png',
  sua: '/food/milk.png',
  thit: '/food/beef.png',
  hai_san: '/food/fish.png',
  dau_phu: '/food/tofu.svg',
  com: '/food/rice.png',
  gia_vi: '/food/other.svg',
  do_kho: '/food/noodles.png',
  trai_cay: '/food/apple.png',
  khac: '/food/other.svg',
}

export function foodIcon(name: string, category: FoodCategory = 'khac'): string {
  const key = normalizeName(name)
  if (!key) return CATEGORY_FALLBACK[category] ?? CATEGORY_FALLBACK.khac

  if (EXACT[key]) return EXACT[key]

  for (const [needle, src] of PREFIX) {
    if (key === needle || key.startsWith(`${needle} `)) return src
  }

  return CATEGORY_FALLBACK[category] ?? CATEGORY_FALLBACK.khac
}

export function categoryIcon(category: FoodCategory): string {
  return CATEGORY_FALLBACK[category] ?? CATEGORY_FALLBACK.khac
}
