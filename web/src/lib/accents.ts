import { normalizeName } from './normalize'

/**
 * Khôi phục dấu cho tên món bị OCR bỏ dấu: "banh gio nhan thit" -> "bánh giò nhân thịt".
 *
 * Chỉ dùng một từ điển nhỏ, thận trọng. Từ nào không chắc (vd "bo" có thể là bò hoặc bơ)
 * thì để nguyên, vì thà thiếu dấu còn hơn sai nghĩa.
 */
const PHRASES: Record<string, string> = {
  'ca chua': 'cà chua',
  'ca rot': 'cà rốt',
  'ca thu': 'cá thu',
  'ca loc': 'cá lóc',
  'ca hoi': 'cá hồi',
  'ca basa': 'cá basa',
  'ca com': 'cá cơm',
  'ca ngu': 'cá ngừ',
  'ca tre': 'cá trê',
  'ca kho': 'cá kho',
  'nuoc mam': 'nước mắm',
  'nuoc tuong': 'nước tương',
  'dau phu': 'đậu phụ',
  'tau hu': 'tàu hũ',
  'thit ba chi': 'thịt ba chỉ',
  'ba roi heo': 'ba rọi heo',
  'ba roi': 'ba rọi',
  'tom the': 'tôm thẻ',
  'tom su': 'tôm sú',
  'xa lach': 'xà lách',
  'bup mo': 'búp mỡ',
  'xuong que': 'xương que',
  'cai be': 'cải bẹ',
  'gia song': 'giá sống',
  'bi xanh': 'bí xanh',
  'bap cai trang': 'bắp cải trắng',
  'cam sanh': 'cam sành',
  'chanh khong hat': 'chanh không hạt',
  'muoi hat': 'muối hạt',
  'nuoc tang luc': 'nước tăng lực',
  'banh mi hoa cuc': 'bánh mì hoa cúc',
  'xuc xich': 'xúc xích',
  'vang sua': 'váng sữa',
  'ca phe': 'cà phê',
  'rang xay': 'rang xây',
  'trung vit': 'trứng vịt',
  'thit tom the': 'thịt tôm thẻ',
  'thit tom': 'thịt tôm',
  'thit heo': 'thịt heo',
  'thit bo': 'thịt bò',
  'thit ga': 'thịt gà',
  'thit xay': 'thịt xay',
  'trung ga': 'trứng gà',
  'trung cut': 'trứng cút',
  'sua tuoi': 'sữa tươi',
  'sua chua': 'sữa chua',
  'sua dac': 'sữa đặc',
  'hanh la': 'hành lá',
  'hanh tay': 'hành tây',
  'hanh tim': 'hành tím',
  'rau cai': 'rau cải',
  'cai xanh': 'cải xanh',
  'bap cai': 'bắp cải',
  'sup lo': 'súp lơ',
  'bong cai': 'bông cải',
  'dua leo': 'dưa leo',
  'dua hau': 'dưa hấu',
  'bi do': 'bí đỏ',
  'khoai tay': 'khoai tây',
  'bap ngot': 'bắp ngọt',
  'com nguoi': 'cơm nguội',
  'mi goi': 'mì gói',
  'mi tom': 'mì tôm',
  'banh mi': 'bánh mì',
  'banh gio': 'bánh giò',
  'banh bao': 'bánh bao',
  'banh cuon': 'bánh cuốn',
  'banh chung': 'bánh chưng',
  'gio lua': 'giò lụa',
  'cha lua': 'chả lụa',
  'cha que': 'chả quế',
  'dau an': 'dầu ăn',
  'hat nem': 'hạt nêm',
  'tuong ca': 'tương cà',
  'pho mai': 'phô mai',
  'ngo gai': 'ngò gai',
  'rau om': 'rau om',
  'ngo ri': 'ngò rí',
  'rau thom': 'rau thơm',
  'nam huong': 'nấm hương',
  'gia do': 'giá đỗ',
  'ot chuong': 'ớt chuông',
  'gao te': 'gạo tẻ',
  'gao nep': 'gạo nếp',
}

/**
 * Chỉ những từ đơn chắc chắn trong ngữ cảnh thực phẩm.
 * Từ mơ hồ như "bi" (bi/bí), "dua" (dưa/dừa), "nam" (nam/nấm) để nguyên.
 */
const WORDS: Record<string, string> = {
  banh: 'bánh',
  gio: 'giò',
  nhan: 'nhân',
  thit: 'thịt',
  sua: 'sữa',
  tuoi: 'tươi',
  nuoc: 'nước',
  mam: 'mắm',
  com: 'cơm',
  trung: 'trứng',
  ga: 'gà',
  cai: 'cải',
  hanh: 'hành',
  la: 'lá',
  tay: 'tây',
  tim: 'tím',
  rot: 'rốt',
  ngot: 'ngọt',
  xao: 'xào',
  hap: 'hấp',
  chien: 'chiên',
  luoc: 'luộc',
  nuong: 'nướng',
  sot: 'sốt',
  xoi: 'xôi',
  chao: 'cháo',
  bun: 'bún',
  pho: 'phở',
  mien: 'miến',
  gao: 'gạo',
  nep: 'nếp',
  duong: 'đường',
  muoi: 'muối',
  tieu: 'tiêu',
  toi: 'tỏi',
  gung: 'gừng',
  ot: 'ớt',
  rau: 'rau',
  qua: 'quả',
  trai: 'trái',
  cu: 'củ',
  nhanh: 'nhánh',
  chuoi: 'chuối',
  tao: 'táo',
}

const PHRASE_KEYS = Object.keys(PHRASES).sort((a, b) => b.length - a.length)

export function restoreAccents(name: string): string {
  const normalized = normalizeName(name)
  if (!normalized) return name

  const tokens = normalized.split(' ')
  const out: string[] = []
  let index = 0

  while (index < tokens.length) {
    let matched = false
    for (const key of PHRASE_KEYS) {
      const words = key.split(' ')
      const slice = tokens.slice(index, index + words.length).join(' ')
      if (slice === key) {
        out.push(PHRASES[key])
        index += words.length
        matched = true
        break
      }
    }
    if (matched) continue

    const token = tokens[index]
    out.push(WORDS[token] ?? token)
    index += 1
  }

  const text = out.join(' ')
  return text.charAt(0).toLocaleUpperCase('vi-VN') + text.slice(1)
}
