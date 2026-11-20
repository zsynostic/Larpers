import os
import sys
import unicodedata
from datetime import date, datetime, timedelta
from html import escape
import pandas as pd
import streamlit as st
import streamlit.components.v1 as components

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

# =====================================================================
# IMPORT CÓ CỜ KIỂM TRA + BẢN DỰ PHÒNG
# =====================================================================
_IMPORT_ERRORS = []


def normalize_name(text: str) -> str:
    text = str(text).strip().lower().replace("đ", "d")
    return "".join(
        c for c in unicodedata.normalize("NFD", text)
        if unicodedata.category(c) != "Mn"
    )


def effective_expiry(item: dict, t_curr: float = 0.0) -> float:
    """Dự phòng: cùng công thức với src/engine.py."""
    base = float(item.get("d_exp", 3.0)) - t_curr
    k_temp = 1.0 if item.get("correct_compartment", True) else 0.2
    k_eth = 0.5 if item.get("near_ethylene", False) else 1.0
    if item.get("opened"):
        usda = {"sua": 7.0, "thit": 2.0, "rau": 3.0, "trung": 5.0}
        t_open = usda.get(normalize_name(item.get("category", "rau")), 3.0)
        return min(base, t_open * k_temp * k_eth)
    return base * k_temp * k_eth


def urgency(days: float) -> float:
    return round(1.0 / (max(0.0, float(days)) + 0.1), 2)


# FIX VIỆC 4: Bộ dữ liệu demo nội bộ — dùng khi src/engine.py + data/recipes.json chưa merge.
# Khi engine thật có mặt, try-import phía dưới sẽ GHI ĐÈ toàn bộ các hàm này.
_DEMO_RECIPES = [
    {
        "name": "Đậu phụ sốt cà chua", "prep_time_min": 20, "tags": ["chinh"],
        "req": [
            {"name": "đậu phụ", "amount": 2, "unit": "bìa"},
            {"name": "cà chua", "amount": 2, "unit": "quả"},
            {"name": "hành lá", "amount": 1, "unit": "bó"},
        ],
        "steps": [
            "Đậu phụ rửa nhẹ, cắt miếng vuông, chiên sơ vàng hai mặt.",
            "Cà chua bổ múi cau, phi thơm hành lá rồi đảo cà chua ra nước sốt.",
            "Cho đậu phụ vào sốt lửa nhỏ 5 phút, nêm vừa ăn, rắc hành lá.",
        ],
    },
    {
        "name": "Canh trứng cà chua", "prep_time_min": 15, "tags": [],
        "req": [
            {"name": "trứng", "amount": 2, "unit": "quả"},
            {"name": "cà chua", "amount": 2, "unit": "quả"},
            {"name": "hành lá", "amount": 1, "unit": "bó"},
        ],
        "steps": [
            "Cà chua bổ múi cau, xào sơ cho ra nước.",
            "Đổ nước đun sôi, đánh tan trứng cho từ từ vào nồi.",
            "Nêm vừa ăn, tắt bếp, rắc hành lá thái nhỏ.",
        ],
    },
    {
        "name": "Trứng chiên hành lá", "prep_time_min": 10, "tags": [],
        "req": [
            {"name": "trứng", "amount": 3, "unit": "quả"},
            {"name": "hành lá", "amount": 1, "unit": "bó"},
        ],
        "steps": [
            "Đánh tan trứng với hành lá thái nhỏ, nêm chút muối.",
            "Đổ vào chảo dầu nóng, chiên vàng hai mặt, cắt miếng vừa ăn.",
        ],
    },
    {
        "name": "Đậu phụ chiên tỏi ớt", "prep_time_min": 15, "tags": ["chien"],
        "req": [
            {"name": "đậu phụ", "amount": 2, "unit": "bìa"},
            {"name": "tỏi", "amount": 1, "unit": "củ"},
        ],
        "steps": [
            "Tỏi băm nhỏ, phi thơm với dầu.",
            "Cho đậu phụ vào chiên vàng, rắc ớt, đảo đều tắt bếp.",
        ],
    },
    {
        "name": "Tôm sốt cà chua", "prep_time_min": 20, "tags": [],
        "req": [
            {"name": "tôm", "amount": 300, "unit": "gram"},
            {"name": "cà chua", "amount": 2, "unit": "quả"},
        ],
        "steps": [
            "Tôm lột vỏ, rửa sạch, ướp chút muối.",
            "Xào cà chua ra nước, cho tôm vào đảo lửa lớn 3 phút.",
        ],
    },
]


def load_json_data():
    """FIX VIỆC 4: fallback trả về bộ công thức demo thay vì list rỗng,
    để web chạy end-to-end cả khi src/engine.py chưa nối được."""
    return [], [], list(_DEMO_RECIPES)


def plan_meals(items, members, recipes, T=3):
    """FIX VIỆC 4: bộ lập kế hoạch dự phòng thực sự hoạt động:
    chặn dị ứng/chế độ ăn -> chấm điểm giải cứu theo urgency -> trả schedule đủ trường
    để UI hiển thị, trừ tồn kho và thống kê. Engine thật sẽ ghi đè hàm này khi nối được."""
    if not items:
        return {
            "status": "SAFE_REFUSAL",
            "reason": "Tủ lạnh hiện đang trống.",
            "suggestion": "Hãy thêm nguyên liệu vào tủ lạnh trước khi gợi ý.",
        }

    allergies, has_chay = set(), False
    for m in members or []:
        for a in (m.get("allergies") or m.get("allergens") or []):
            if str(a).strip() and _fold(a) != "khác":
                allergies.add(str(a).strip())
        if "chay" in (m.get("diet") or []):
            has_chay = True

    meat_tokens = {"thịt", "tôm", "cua", "cá", "mực", "gà", "bò", "heo"}
    safe_recipes = []
    for r in recipes or []:
        req_names = [str(q.get("name", "")) for q in r.get("req", []) if isinstance(q, dict)]
        if has_chay and any(set(_fold(n).split()) & meat_tokens for n in req_names):
            continue
        if any(matches_allergen(n, a) for n in req_names for a in allergies):
            continue
        safe_recipes.append(r)

    if not safe_recipes:
        allergy_txt = ", ".join(sorted(allergies)) if allergies else "ràng buộc chế độ ăn"
        return {
            "status": "SAFE_REFUSAL",
            "reason": f"Không còn món nào an toàn với {allergy_txt} của các thành viên.",
            "suggestion": "Hãy điều chỉnh danh sách dị ứng trong hồ sơ hoặc bổ sung nguyên liệu khác.",
        }

    scored = []
    for r in safe_recipes:
        rescued, missing, score = [], [], 0.0
        for q in r.get("req", []):
            nm = str(q.get("name", ""))
            hit = None
            for it in items:
                if float(it.get("qty", it.get("quantity", 0)) or 0) <= 0:
                    continue
                if name_matches(nm, str(it.get("name", ""))):
                    hit = it
                    break
            if hit is not None:
                score += 2.0 + urgency(effective_expiry(hit, 0.0))
                rescued.append(str(hit.get("name", "")))
            else:
                missing.append(nm)
        scored.append((score, r, rescued, missing))

    scored.sort(key=lambda x: (-x[0], str(x[1].get("name", ""))))
    # FIX 7: xếp món theo ĐỘ KHẢ THI trước khi chọn top T:
    #   1) món ĐỦ nguyên liệu (không thiếu gì) luôn đứng đầu;
    #   2) món còn thiếu chỉ lấp chỗ trống khi chưa đủ T bữa;
    #   3) món không có bất kỳ nguyên liệu nào trong tủ bị loại hẳn.
    # Nhờ đó engine tự trả schedule đúng — tầng hiển thị chỉ cần vẽ ra.
    _full = [s for s in scored if not s[3]]
    _partial = [s for s in scored if s[3] and len(s[2]) > 0]
    chosen = (_full + _partial)[: max(1, int(T))]
    schedule = []
    for i, (score, r, rescued, missing) in enumerate(chosen, start=1):
        schedule.append({
            "meal_index": i,
            "dish_name": str(r.get("name", "Món ăn")),
            "prep_time_min": int(r.get("prep_time_min", r.get("prep_time", 20)) or 20),
            "score": round(score, 2),
            "rescued_ingredients": rescued,
            "missing_ingredients": missing,
        })

    expiry_alerts = []
    for it in items:
        try:
            days = effective_expiry(it, 0.0)
        except Exception:
            continue
        if days <= 1.0:
            expiry_alerts.append(f"🔴 {it.get('name', 'Thực phẩm')}: hạn thực tế còn khoảng {max(0.0, days):.1f} ngày — ưu tiên dùng ngay.")

    return {"status": "OK", "schedule": schedule, "expiry_alerts": expiry_alerts}


def _fold(s: str) -> str:
    return " ".join(unicodedata.normalize("NFC", str(s or "")).lower().split())


def name_matches(req_name: str, inv_name: str) -> bool:
    """Dự phòng: cụm từ của nguyên liệu nằm trọn (theo từ, giữ dấu) trong tên tồn kho."""
    req, inv = _fold(req_name).split(), _fold(inv_name).split()
    n = len(req)
    return n > 0 and any(inv[i:i + n] == req for i in range(len(inv) - n + 1))


def matches_allergen(item_name: str, allergen: str) -> bool:
    """Dự phòng: khớp theo từ, giữ dấu (không có nhóm dị nguyên)."""
    a = _fold(allergen)
    return bool(a) and a != "khác" and name_matches(a, item_name)


try:
    import src.engine as _eng
    ENGINE_OK = True
    for _fn_name in (
        "effective_expiry", "urgency", "plan_meals", "load_json_data",
        "normalize_name", "name_matches", "matches_allergen",
    ):
        if hasattr(_eng, _fn_name):
            globals()[_fn_name] = getattr(_eng, _fn_name)
except Exception as e:
    ENGINE_OK = False
    _IMPORT_ERRORS.append(f"src.engine ({e})")

try:
    from src.notify import render_expiry_banners, notify_action
    NOTIFY_OK = True
except Exception as e:
    NOTIFY_OK = False
    _IMPORT_ERRORS.append(f"src.notify ({e})")

    def render_expiry_banners(inventory, eff_fn=None):
        """FIX VIỆC 4: banner cảnh báo hạn dự phòng (bản cũ là pass -> banner chết
        khi src.notify chưa nối). Có src.notify thật thì bản thật tự ghi đè."""
        urgent, soon = [], []
        for it in inventory or []:
            try:
                days = eff_fn(it) if eff_fn else effective_expiry(to_engine_item(it), 0.0)
            except Exception:
                continue
            if days <= 1.0:
                urgent.append(f"{it.get('name', 'Thực phẩm')} (còn khoảng {max(0.0, days):.1f} ngày)")
            elif days <= 3.0:
                soon.append(f"{it.get('name', 'Thực phẩm')} (còn khoảng {max(0.0, days):.1f} ngày)")
        if urgent:
            st.error("🔴 Khẩn cấp — dùng ngay hoặc bỏ: " + ", ".join(urgent))
        if soon:
            st.warning("🟡 Cần ăn sớm trong 1–3 ngày tới: " + ", ".join(soon))

    def notify_action(action_type, target_name="", members=None):
        """FIX VIỆC 4: dự phòng kiểm tra dị ứng khi thêm món (bản cũ là pass)."""
        if action_type == "add" and target_name and members:
            hits = sorted({
                str(m.get("name", "thành viên"))
                for m in members
                for a in (m.get("allergies") or m.get("allergens") or [])
                if str(a).strip() and _fold(a) != "khác" and matches_allergen(target_name, str(a))
            })
            if hits:
                st.toast(f"Cảnh báo dị ứng: {target_name} trùng dị ứng của {', '.join(hits)}!", icon="⚠️")

try:
    from src.router import ChefGuardNLRouter
    ROUTER_OK = True
except Exception as e:
    ROUTER_OK = False
    _IMPORT_ERRORS.append(f"src.router ({e})")

    # FIX VIỆC 4: router dự phòng bằng từ khóa — chat NL luôn có phản hồi kể cả khi
    # src.router chưa merge. Router thật (ChefGuardNLRouter của team) sẽ ghi đè class này.
    import re as _re

    class ChefGuardNLRouter:
        _ADD_RE = _re.compile(
            r"(\d+(?:[.,]\d+)?)\s*(kg|kilo|gram|gr|g|lít|lit|l|ml|quả|cái|hộp|gói|chai|bó|củ|bìa|phần)?\s*(.+)$",
            _re.IGNORECASE,
        )

        def _parse_add(self, query: str):
            q = str(query or "").strip()
            q = _re.sub(r"^(thêm|mua|bỏ vào tủ|cho vào tủ|thêm vào tủ)\s*", "", q, flags=_re.IGNORECASE).strip()
            m = self._ADD_RE.search(q)
            if not m:
                return None
            qty = float(str(m.group(1)).replace(",", "."))
            unit = (m.group(2) or "phần").lower()
            name = m.group(3)
            name = _re.sub(r"\s*(vào tủ lạnh|vào tủ|nhé|nha)\s*$", "", name, flags=_re.IGNORECASE).strip()
            if not name:
                return None
            return {
                "name": name.strip().capitalize(),
                "quantity": qty,
                "unit": unit,
                "days_left": 5,
            }

        def route_and_respond(self, query, inventory=None, members=None):
            q = _fold(query)
            if any(k in q for k in ("ăn gì", "gợi ý", "thực đơn", "nấu gì", "đói", "bữa")):
                return {"type": "RECOMMEND", "data": {}, "reply": "Đã tạo gợi ý thực đơn."}
            if any(k in q for k in ("thêm", "mua", "cho vào tủ", "bỏ vào tủ")):
                item = self._parse_add(str(query))
                if item:
                    return {
                        "type": "ADD_ITEM",
                        "item": item,
                        "reply": f"Đã thêm {item['name']} ({item['quantity']:g} {item['unit']}) vào tủ lạnh.",
                    }
                return {"type": "TEXT", "reply": "Mình chưa hiểu món cần thêm. Ví dụ: 'thêm 1 kg thịt bò vào tủ lạnh'."}
            if any(k in q for k in ("hết hạn", "sắp hỏng", "cảnh báo", "còn bao lâu")):
                urgent = [
                    str(it.get("name", "?"))
                    for it in (inventory or [])
                    if item_effective_days(it) <= 1.0
                ]
                if urgent:
                    return {"type": "TEXT", "reply": "Đang khẩn cấp (≤ 1 ngày): " + ", ".join(urgent) + ". Hãy bấm 'Tạo gợi ý món ăn' để giải cứu ngay!"}
                return {"type": "TEXT", "reply": "Tốt lắm, hiện không có món nào ở mức khẩn cấp (≤ 1 ngày)."}
            return {
                "type": "TEXT",
                "reply": "Mình có thể: gợi ý thực đơn ('hôm nay ăn gì'), thêm thực phẩm ('thêm 1 kg thịt bò'), hoặc kiểm tra đồ sắp hết hạn ('có gì sắp hết hạn?').",
            }

try:
    for _k, _v in {
        "theme.base": "light",
        "theme.backgroundColor": "#f7f9f6",
        "theme.secondaryBackgroundColor": "#ffffff",
        "theme.textColor": "#1f2d26",
        "theme.primaryColor": "#1b6b4f",
    }.items():
        st._config.set_option(_k, _v)
except Exception:
    pass

st.set_page_config(page_title="ChefGuard", page_icon="🥬", layout="wide")

# =====================================================================
# CẤU HÌNH & TỪ ĐIỂN HIỂN THỊ
# =====================================================================
ALLERGY_OPTIONS = [
    "Tôm", "Cua", "Hải sản", "Đậu phộng", "Sữa",
    "Trứng", "Đậu nành", "Lúa mì", "Cá", "Khác"
]
HEALTH_RISK_OPTIONS = {
    "Gout (hệ số 0.3)": "gout",
    "Tiểu đường (hệ số 0.4)": "tieu_duong",
}
CATEGORIES = [
    "Rau củ", "Trái cây", "Thịt", "Cá & hải sản",
    "Sữa & chế phẩm", "Trứng", "Đồ khô", "Khác"
]
COMPARTMENTS = ["Ngăn mát", "Ngăn đông", "Ngăn rau củ", "Cửa tủ"]

# Issue #24: mỗi danh mục có một ngăn chuẩn. Form Thêm và form Sửa dùng chung
# bảng này để hệ thống tự đối chiếu đúng/sai ngăn thay vì bắt người dùng tự đánh giá.
COMPARTMENT_FOR_CATEGORY = {
    "Rau củ": "Ngăn rau củ",
    "Trái cây": "Ngăn rau củ",
    "Thịt": "Ngăn đông",
    "Cá & hải sản": "Ngăn đông",
    "Sữa & chế phẩm": "Ngăn mát",
    "Trứng": "Ngăn mát",
    "Đồ khô": "Cửa tủ",
    "Khác": "Ngăn mát",
}


def suggested_compartment(category: str) -> str:
    """Ngăn chuẩn theo danh mục thực phẩm."""
    return COMPARTMENT_FOR_CATEGORY.get(str(category or "Khác"), "Ngăn mát")


def compartment_is_correct(category: str, compartment: str) -> bool:
    """Đúng ngăn khi để đúng ngăn chuẩn; rau củ để ngăn mát vẫn chấp nhận được."""
    want = suggested_compartment(category)
    got = str(compartment or "").strip()
    if got == want:
        return True
    return want == "Ngăn rau củ" and got == "Ngăn mát"

CATEGORY_TO_ENGINE = {
    "Rau củ": "rau",
    "Trái cây": "rau",
    "Thịt": "thit",
    "Cá & hải sản": "thit",
    "Sữa & chế phẩm": "sua",
    "Trứng": "trung",
    "Đồ khô": "rau",
    "Khác": "rau",
}
ENGINE_TO_CATEGORY = {
    "sua": "Sữa & chế phẩm",
    "thit": "Thịt",
    "rau": "Rau củ",
    "trung": "Trứng",
}
CATEGORY_EMOJI = {
    "Rau củ": "🥬", "Trái cây": "🍎", "Thịt": "🥩", "Cá & hải sản": "🐟",
    "Sữa & chế phẩm": "🥛", "Trứng": "🥚", "Đồ khô": "🌾", "Khác": "🍽️",
}
NAME_EMOJI = {
    "cà rốt": "🥕", "cà chua": "🍅", "khoai tây": "🥔", "bắp": "🌽", "ngô": "🌽",
    "hành": "🧅", "tỏi": "🧄", "ớt": "🌶️", "dưa leo": "🥒", "dưa chuột": "🥒",
    "bông cải": "🥦", "cà tím": "🍆", "nấm": "🍄", "chuối": "🍌", "táo": "🍎",
    "cam": "🍊", "chanh": "🍋", "nho": "🍇", "dâu": "🍓", "xoài": "🥭",
    "dưa hấu": "🍉", "gà": "🍗", "heo": "🥓", "bò": "🥩", "tôm": "🦐",
    "cua": "🦀", "mực": "🦑", "cá": "🐟", "sữa": "🥛", "phô mai": "🧀",
    "bơ": "🧈", "trứng": "🥚", "đậu phụ": "🫘", "đậu hũ": "🫘", "gạo": "🍚", "mì": "🍜", "bánh mì": "🍞",
}
DAYS_VN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]


def food_emoji(item):
    name = str(item.get("name", "")).lower()
    for key, icon in NAME_EMOJI.items():
        if key in name:
            return icon
    return CATEGORY_EMOJI.get(item.get("category", "Khác"), "🍽️")


# =====================================================================
# CSS ĐỒNG BỘ BRAND XANH LÁ & NÚT BẤM TO RÕ
# =====================================================================
st.markdown("""
<style>
:root {
    --line: #cfd8d1;
    --ink: #1f2d26;
    --muted: #55675c;
    --green: #28745a;
    --green-dark: #174c3c;
    --green-soft: #eef4ef;
}

.stApp { background: #f7f9f6; color: var(--ink); color-scheme: light; }
[data-testid="stHeader"] { background: transparent; }
.main .block-container { padding-top: 1.6rem; padding-bottom: 2.5rem; max-width: 1200px; }
.stApp h1, .stApp h2, .stApp h3, .stApp h4, .stApp p, .stApp label, .stApp li,
[data-testid="stWidgetLabel"] p, [data-testid="stMarkdownContainer"] p { color: var(--ink); }
[data-testid="stCaptionContainer"], [data-testid="stCaptionContainer"] p { color: var(--muted) !important; }

/* Tab điều hướng */
button[data-baseweb="tab"] { padding: 0.65rem 1.1rem !important; }
button[data-baseweb="tab"] p { color: #3d5247 !important; font-weight: 600; font-size: 1.03rem; }
button[data-baseweb="tab"][aria-selected="true"] p { color: var(--green-dark) !important; font-weight: 700; }
div[data-baseweb="tab-highlight"] { background-color: var(--green) !important; height: 3px !important; }

/* Input, Select, Date */
[data-baseweb="input"], [data-baseweb="input"] *,
[data-baseweb="textarea"], [data-baseweb="textarea"] *,
[data-baseweb="select"], [data-baseweb="select"] * {
    background-color: #ffffff !important;
    color: var(--ink) !important;
    -webkit-text-fill-color: var(--ink) !important;
    border-color: transparent !important;
    box-shadow: none !important;
}
[data-baseweb="input"], [data-baseweb="textarea"], [data-baseweb="select"] > div {
    border: 1px solid var(--line) !important;
    border-radius: 10px !important;
}
[data-baseweb="input"] input::placeholder, [data-baseweb="textarea"] textarea::placeholder {
    color: #8a978f !important;
    -webkit-text-fill-color: #8a978f !important;
}
[data-baseweb="select"] svg, [data-baseweb="input"] svg { fill: var(--muted) !important; color: var(--muted) !important; }
[data-baseweb="select"] span[data-baseweb="tag"], [data-baseweb="select"] span[data-baseweb="tag"] * {
    background-color: #dcfce7 !important;
    color: #166534 !important;
    -webkit-text-fill-color: #166534 !important;
}

/* Popover & Lịch */
div[data-baseweb="popover"] ul, div[data-baseweb="popover"] li, div[data-baseweb="popover"] [role="listbox"],
div[data-baseweb="calendar"], div[data-baseweb="calendar"] div, div[data-baseweb="calendar"] button {
    background-color: #ffffff !important;
    color: var(--ink) !important;
    -webkit-text-fill-color: var(--ink) !important;
}
div[data-baseweb="popover"] li:hover { background-color: var(--green-soft) !important; }
div[data-baseweb="calendar"] [aria-selected="true"], div[data-baseweb="calendar"] [aria-selected="true"] div {
    background-color: var(--green) !important;
    color: #ffffff !important;
    -webkit-text-fill-color: #ffffff !important;
}
div[data-baseweb="popover"] > div { border: 1px solid var(--line); border-radius: 10px; }

/* Form, Expander, Metric */
[data-testid="stForm"], [data-testid="stExpander"] details {
    background: #ffffff !important;
    border: 1px solid var(--line) !important;
    border-radius: 14px !important;
}
[data-testid="stExpander"] summary, [data-testid="stExpander"] summary * {
    background: #ffffff !important;
    color: var(--ink) !important;
    font-weight: 600;
}
div[data-testid="stMetric"] {
    background: #ffffff;
    border: 1px solid var(--line);
    padding: 0.9rem 1.1rem;
    border-radius: 14px;
}
[data-testid="stMetricLabel"] p, [data-testid="stMetricValue"] { color: var(--ink) !important; }

/* Nút bấm đủ to & phân cấp Primary / Secondary */
[data-testid^="stBaseButton"] {
    min-height: 2.85rem !important;
    padding: 0.55rem 1.25rem !important;
    font-size: 0.98rem !important;
    font-weight: 600 !important;
    border-radius: 10px !important;
    transition: all 0.15s ease;
}
[data-testid="stBaseButton-secondary"], [data-testid="stFormSubmitButton"] button {
    background: #ffffff !important;
    border: 1.5px solid var(--line) !important;
    color: var(--ink) !important;
}
[data-testid="stBaseButton-secondary"]:hover, [data-testid="stFormSubmitButton"] button:hover {
    border-color: var(--green) !important;
    background: var(--green-soft) !important;
    color: var(--green-dark) !important;
}
[data-testid="stBaseButton-primary"] {
    background: var(--green) !important;
    border: 1.5px solid var(--green) !important;
    color: #ffffff !important;
}
[data-testid="stBaseButton-primary"] * { color: #ffffff !important; }
[data-testid="stBaseButton-primary"]:hover {
    background: var(--green-dark) !important;
    border-color: var(--green-dark) !important;
}

/* Form dạng bảng */
[data-testid="stHorizontalBlock"]:has(.rowmark) {
    gap: 0 !important;
    align-items: stretch !important;
    background: #ffffff;
    border: 1px solid var(--line);
    margin-top: -1px;
}
[data-testid="stHorizontalBlock"]:has(.rowmark) > [data-testid="stColumn"],
[data-testid="stHorizontalBlock"]:has(.rowmark) > [data-testid="column"] { padding: 0.45rem 0.75rem; min-width: 0; }
[data-testid="stHorizontalBlock"]:has(.rowmark) > [data-testid="stColumn"]:first-child,
[data-testid="stHorizontalBlock"]:has(.rowmark) > [data-testid="column"]:first-child {
    background: var(--green-soft);
    border-right: 1px solid var(--line);
    display: flex;
    align-items: center;
}
.cell-label { font-weight: 600; color: var(--ink); }
.table-gap { height: 0.9rem; }

/* Bảng dữ liệu HTML */
.tbl-wrap { background: #ffffff; border: 1px solid var(--line); border-radius: 12px; overflow-x: auto; margin-bottom: 1rem; }
.tbl { width: 100%; border-collapse: collapse; font-size: 0.94rem; color: var(--ink); }
.tbl th { background: var(--green-soft); text-align: left; padding: 0.65rem 0.85rem; font-weight: 700; border-bottom: 1px solid var(--line); white-space: nowrap; }
.tbl td { padding: 0.6rem 0.85rem; border-bottom: 1px solid #e6ece7; white-space: nowrap; }
.tbl tr:last-child td { border-bottom: none; }

/* Header Hero */
.hero {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem;
    padding: 1.5rem 1.8rem; border-radius: 18px;
    background: linear-gradient(120deg, #174c3c, #28745a);
    margin-bottom: 1.2rem;
}
.stApp .hero h1 { color: #ffffff !important; margin: 0; font-size: 2.1rem; }
.stApp .hero p { color: #e0f1e7 !important; margin: 0.4rem 0 0; font-size: 1rem; }
.hero-emoji { font-size: 2.5rem; letter-spacing: 0.35rem; white-space: nowrap; }

/* Empty State Card */
.empty-card {
    background: #ffffff;
    border: 1.5px dashed #b7c8bc;
    border-radius: 16px;
    padding: 2.2rem 1.5rem;
    text-align: center;
    margin: 0.8rem 0 1.2rem;
}
.empty-card .empty-icon { font-size: 2.6rem; margin-bottom: 0.5rem; }
.empty-card h4 { margin: 0 0 0.35rem; color: var(--green-dark) !important; font-size: 1.15rem; }
.empty-card p { margin: 0; color: var(--muted) !important; font-size: 0.95rem; }

/* SAFE_REFUSAL Card */
.refusal-card {
    background: #fff8f8;
    border: 1.5px solid #f5c2c7;
    border-left: 6px solid #dc2626;
    border-radius: 14px;
    padding: 1.25rem 1.4rem;
    margin: 1rem 0;
}
.refusal-badge {
    display: inline-block;
    background: #fee2e2;
    color: #991b1b;
    font-weight: 700;
    font-size: 0.82rem;
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
    margin-bottom: 0.6rem;
}
.refusal-title { font-size: 1.12rem; font-weight: 700; color: #7f1d1d !important; margin: 0 0 0.45rem; }
.refusal-reason { color: #1f2d26 !important; margin: 0 0 0.75rem; line-height: 1.5; }
.refusal-suggestion {
    background: #ffffff;
    border: 1px solid #fecaca;
    border-radius: 10px;
    padding: 0.75rem 0.95rem;
    color: #166534 !important;
    font-weight: 500;
}

/* Recipe Card */
.recipe-card {
    background: #ffffff;
    border: 1px solid var(--line);
    border-left: 5px solid var(--green);
    border-radius: 14px;
    padding: 1.15rem 1.35rem;
    margin-bottom: 0.75rem;
}
.recipe-card h4 { margin: 0 0 0.4rem; color: var(--green-dark) !important; font-size: 1.15rem; }
.recipe-meta { font-size: 0.88rem; color: var(--muted) !important; margin-bottom: 0.5rem; }

/* Tag & Chú thích */
.allergy-tag {
    display: inline-block; background: #fee2e2; color: #b42318 !important;
    border: 1px solid #fecaca; border-radius: 999px;
    padding: 0.35rem 0.75rem; margin: 0.15rem 0.25rem 0.15rem 0; font-weight: 600;
}
.legend { display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 0.5rem 0 1rem; }
.legend span { border-radius: 999px; padding: 0.35rem 0.75rem; font-size: 0.84rem; font-weight: 600; }
.stApp .legend-red { background: #fee2e2; color: #991b1b; }
.stApp .legend-yellow { background: #fef3c7; color: #92400e; }
.stApp .legend-green { background: #dcfce7; color: #166534; }
/* FIX VIỆC 1 + Issue #13: ẩn chữ tiếng Anh mặc định của Streamlit (Deploy, Main menu)
   nhưng KHÔNG ẩn cả stToolbar. Nút mở lại thanh bên nằm trong stToolbar
   (stToolbarActions -> stExpandSidebarButton), nếu ẩn cả thanh công cụ thì thu gọn
   khung chat "Hỏi ChefGuard" xong là kẹt, phải xoá cache mới mở lại được. */
[data-testid="stAppDeployButton"],
[data-testid="stDeployButton"],
[data-testid="stMainMenu"],
[data-testid="stStatusWidget"] { display: none !important; }

/* Luôn giữ nút thu gọn / mở rộng thanh bên, kể cả khi thanh bên đã thu gọn */
[data-testid="stSidebarCollapseButton"],
[data-testid="stExpandSidebarButton"],
[data-testid="stSidebarCollapsedControl"],
[data-testid="collapsedControl"] {
    display: flex !important;
    visibility: visible !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    z-index: 1000000 !important;
}
[data-testid="stExpandSidebarButton"] {
    background: #ffffff !important;
    border: 1px solid var(--line) !important;
    border-radius: 10px !important;
    color: var(--green-dark) !important;
}

@media (max-width: 700px) { .hero-emoji { display: none; } }
</style>
""", unsafe_allow_html=True)

components.html("""
<script>
(function () {
  const W = window.parent;
  const doc = W.document;

  if (W.__enterNavHandler) {
    doc.removeEventListener("keydown", W.__enterNavHandler, true);
  }

  function handler(e) {
    if (e.key !== "Enter" || e.isComposing) return;

    const el = e.target;
    if (!el || el.tagName !== "INPUT") return;

    const form = el.closest('[data-testid="stForm"]');
    if (!form) return;

    // Form trong sidebar (khung chat NL): để Enter gửi lệnh bình thường
    if (form.closest('[data-testid="stSidebar"]')) return;

    const isSelect = el.getAttribute("role") === "combobox" || el.closest('[data-baseweb="select"]');
    if (isSelect && el.getAttribute("aria-expanded") === "true") return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const fields = Array.from(
      form.querySelectorAll('input, [data-testid="stFormSubmitButton"] button')
    ).filter(f => !f.disabled && f.type !== "hidden" && f.offsetParent !== null);

    const i = fields.indexOf(el);
    const next = fields[i + 1];
    if (next) {
      next.focus();
      if (next.tagName === "INPUT" && typeof next.select === "function" && !next.closest('[data-baseweb="select"]')) {
        next.select();
      }
    }
  }

  W.__enterNavHandler = handler;
  doc.addEventListener("keydown", handler, true);
})();
</script>
""", height=0)


# =====================================================================
# COMPONENT UI DÙNG CHUNG
# =====================================================================
def render_empty_state(icon: str, title: str, subtitle: str):
    st.markdown(f"""
    <div class="empty-card">
      <div class="empty-icon">{icon}</div>
      <h4>{escape(title)}</h4>
      <p>{escape(subtitle)}</p>
    </div>
    """, unsafe_allow_html=True)


def render_safe_refusal(payload: dict):
    """Render dict {status, reason, suggestion} thành thẻ cảnh báo, không dump JSON thô."""
    status_label = escape(str(payload.get("status", "SAFE_REFUSAL")))
    reason = escape(str(payload.get("reason", "Hệ thống từ chối đề xuất món ăn do phát hiện rủi ro an toàn thực phẩm.")))
    suggestion = escape(str(payload.get("suggestion", "Vui lòng kiểm tra lại nguyên liệu trong tủ lạnh hoặc điều chỉnh tùy chọn.")))

    st.markdown(f"""
    <div class="refusal-card">
      <div class="refusal-badge">🛡️ CHẶN AN TOÀN · {status_label}</div>
      <div class="refusal-title">Không thể gợi ý món ăn phù hợp với điều kiện hiện tại</div>
      <p class="refusal-reason"><strong>Lý do:</strong> {reason}</p>
      <div class="refusal-suggestion">💡 <strong>Gợi ý xử lý:</strong> {suggestion}</div>
    </div>
    """, unsafe_allow_html=True)


def render_recommendation_problem(rec: dict):
    """SAFE_REFUSAL -> thẻ đỏ; trạng thái lỗi khác (vd NO_RECIPES) -> cảnh báo thường."""
    if rec.get("status") == "SAFE_REFUSAL":
        render_safe_refusal(rec)
    else:
        st.warning(f"⚠️ {rec.get('reason', 'Không tạo được gợi ý.')} {rec.get('suggestion', '')}")


def html_table(df, row_colors=None):
    def fmt(v):
        return f"{v:g}" if isinstance(v, float) else str(v)

    head = "".join(f"<th>{escape(str(c))}</th>" for c in df.columns)
    body = ""
    for n, (_, r) in enumerate(df.iterrows()):
        style = f' style="background:{row_colors[n]}"' if row_colors else ""
        body += f"<tr{style}>" + "".join(f"<td>{escape(fmt(v))}</td>" for v in r) + "</tr>"
    return f'<div class="tbl-wrap"><table class="tbl"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def cell(label):
    left, right = st.columns([1, 2])
    with left:
        st.markdown(f'<span class="rowmark"></span><div class="cell-label">{label}</div>', unsafe_allow_html=True)
    return right


# =====================================================================
# CHUẨN HÓA DỮ LIỆU UI <-> ENGINE <-> ROUTER <-> NOTIFY
# =====================================================================
def normalize_router_item(raw_item: dict) -> dict:
    """Đảm bảo item từ router ADD_ITEM luôn có đủ expiry_date (date), category, quantity, unit."""
    today = date.today()
    exp_val = raw_item.get("expiry_date")
    if isinstance(exp_val, str):
        try:
            exp_date = date.fromisoformat(exp_val)
        except ValueError:
            exp_date = today + timedelta(days=int(float(raw_item.get("days_left", raw_item.get("d_exp", 5)))))
    elif isinstance(exp_val, date):
        exp_date = exp_val
    else:
        exp_date = today + timedelta(days=int(float(raw_item.get("days_left", raw_item.get("d_exp", 5)))))

    raw_cat = str(raw_item.get("category", "Khác"))
    if raw_cat in CATEGORIES:
        ui_cat = raw_cat
    else:
        ui_cat = ENGINE_TO_CATEGORY.get(normalize_name(raw_cat), "Khác")

    qty_val = float(raw_item.get("quantity", raw_item.get("qty", 1.0)))
    return {
        "name": str(raw_item.get("name", "Thực phẩm")).strip(),
        "quantity": max(0.1, qty_val),
        "unit": str(raw_item.get("unit", "phần")).strip() or "phần",
        "expiry_date": exp_date,
        "category": ui_cat,
        "opened": bool(raw_item.get("opened", False)),
        "correct_compartment": bool(raw_item.get("correct_compartment", True)),
        "near_ethylene": bool(raw_item.get("near_ethylene", False)),
    }


def to_engine_item(ui_item: dict) -> dict:
    """Chuyển item từ UI sang dict cho src/engine.py (giữ cả expiry_date cho notify.py)."""
    exp_date = ui_item.get("expiry_date")
    if not isinstance(exp_date, date):
        exp_date = date.today() + timedelta(days=int(float(ui_item.get("d_exp", 3))))
    return {
        "name": ui_item["name"],
        "qty": float(ui_item.get("quantity", ui_item.get("qty", 1.0))),
        "quantity": float(ui_item.get("quantity", ui_item.get("qty", 1.0))),
        "unit": ui_item.get("unit", "phần"),
        "d_exp": float((exp_date - date.today()).days),
        "expiry_date": exp_date,
        "category": CATEGORY_TO_ENGINE.get(ui_item.get("category", "Khác"), "rau"),
        "opened": bool(ui_item.get("opened", False)),
        "correct_compartment": bool(ui_item.get("correct_compartment", True)),
        "near_ethylene": bool(ui_item.get("near_ethylene", False)),
    }


def build_universal_members() -> list[dict]:
    """Danh sách thành viên chứa cả 'allergies' lẫn 'allergens', 'diet', 'health_risks'."""
    p = st.session_state.user_profile
    if p["type"] == "Cá nhân":
        allergies_list = [a for a in p.get("allergies", []) if a != "Khác"]
        return [{
            "name": p.get("name") or "Người dùng",
            "allergies": allergies_list,
            "allergens": allergies_list,
            "diet": ["chay"] if p.get("is_chay") else [],
            "health_risks": list(p.get("health_risks", [])),
        }]
    members_out = []
    for m in p.get("members", []):
        allergies_list = [a for a in m.get("allergies", []) if a != "Khác"]
        members_out.append({
            "name": m.get("name", "Thành viên"),
            "allergies": allergies_list,
            "allergens": allergies_list,
            "diet": ["chay"] if m.get("is_chay") else [],
            "health_risks": list(m.get("health_risks", [])),
        })
    return members_out


def deduct_inventory_quantity(inv_item: dict, req_qty: float, req_unit: str):
    """Quy đổi đơn vị cơ bản (kg<->gram, lít<->ml) khi trừ tồn kho.
    Khác họ đơn vị (vd 'củ' với 'gram') -> trừ tối đa 1 đơn vị tồn kho."""
    inv_u = normalize_name(inv_item.get("unit", ""))
    req_u = normalize_name(req_unit)
    inv_q = float(inv_item.get("quantity", 0.0))

    if inv_u == req_u or not req_u:
        delta = req_qty
    elif inv_u == "kg" and req_u in ("gram", "g", "gr"):
        delta = req_qty / 1000.0
    elif inv_u in ("gram", "g", "gr") and req_u == "kg":
        delta = req_qty * 1000.0
    elif inv_u in ("lit", "l") and req_u == "ml":
        delta = req_qty / 1000.0
    elif inv_u == "ml" and req_u in ("lit", "l"):
        delta = req_qty * 1000.0
    else:
        delta = min(1.0, inv_q)

    inv_item["quantity"] = round(max(0.0, inv_q - delta), 2)


# =====================================================================
# FIX 1: BỘ SO KHỚP DÀNH RIÊNG CHO VIỆC TRỪ TỒN KHO
# (tự chủ - không phụ thuộc name_matches/normalize_name bị src.engine override,
#  không phân biệt hoa/thường, dấu tiếng Việt, khoảng trắng thừa)
# =====================================================================
def _local_normalize(text) -> str:
    text = str(text or "").strip().lower().replace("đ", "d")
    return "".join(
        c for c in unicodedata.normalize("NFD", text)
        if unicodedata.category(c) != "Mn"
    )


def _local_tokens(text) -> list:
    return _local_normalize(" ".join(str(text or "").split())).split()


def deduction_match_score(req_name, inv_name) -> int:
    """Điểm khớp tên nguyên liệu với tồn kho:
    5 = trùng tên hoàn toàn; 4 = cụm từ yêu cầu nằm trong tên tồn kho;
    3 = cụm từ tồn kho (>=2 từ) nằm trong yêu cầu; 2/1 = chuỗi chứa nhau; 0 = không khớp."""
    req_t = _local_tokens(req_name)
    inv_t = _local_tokens(inv_name)
    if not req_t or not inv_t:
        return 0
    if req_t == inv_t:
        return 5
    n = len(req_t)
    if n <= len(inv_t) and any(inv_t[i:i + n] == req_t for i in range(len(inv_t) - n + 1)):
        return 4
    m = len(inv_t)
    if m >= 2 and m <= n and any(req_t[i:i + m] == inv_t for i in range(n - m + 1)):
        return 3
    # FIX: cụm từ chung dài >= 2 từ (vd: "thịt bò xay" vẫn khớp "THỊT BÒ MỸ")
    best_run = 0
    for i in range(n):
        for j in range(len(inv_t)):
            k = 0
            while i + k < n and j + k < len(inv_t) and req_t[i + k] == inv_t[j + k]:
                k += 1
            best_run = max(best_run, k)
    if best_run >= 2:
        return 3
    # FIX: tồn kho 1 từ nằm trong yêu cầu nhiều từ (vd: "Tôm" khớp "tôm sú")
    if len(inv_t) == 1 and inv_t[0] in req_t:
        return 2
    req_s, inv_s = _local_normalize(req_name), _local_normalize(inv_name)
    if len(req_s) >= 4 and req_s in inv_s:
        return 2
    if len(inv_s) >= 4 and inv_s in req_s:
        return 1
    return 0


def _best_inventory_match(req_name, inventory):
    """FIX 6: phiên bản thuần của find_inventory_for_requirement — nhận list tồn kho bất kỳ
    thay vì đọc trực tiếp session_state, để cả lúc SINH GỢI Ý (đánh dấu ✅/🛒 trên thẻ món)
    lẫn lúc TRỪ TỒN KHO (nút Nấu món này ngay) dùng chung một bộ so khớp -> dấu hiệu trên
    thẻ món luôn khớp với số món thực sự được trừ."""
    today_d = date.today()
    best, best_score = None, 0
    for inv_item in inventory or []:
        exp_date = inv_item.get("expiry_date")
        if isinstance(exp_date, datetime):
            exp_date = exp_date.date()
        if isinstance(exp_date, date) and exp_date < today_d:
            continue  # không dùng đồ quá hạn
        try:
            q = float(inv_item.get("quantity", 0.0))
        except (TypeError, ValueError):
            q = 0.0
        if q <= 0:
            continue
        score = deduction_match_score(req_name, str(inv_item.get("name", "")))
        if score > best_score:
            best, best_score = inv_item, score
    return best


def find_inventory_for_requirement(req_name):
    """FIX 1b: chọn món tồn kho còn hàng, chưa quá hạn, khớp tên tốt nhất với nguyên liệu yêu cầu.
    Trước đây vòng lặp trừ tồn kho dùng name_matches (có thể bị src.engine override) và
    lấy phần tử đầu tiên khớp, khiến nhiều tình huống không trừ được món nào."""
    return _best_inventory_match(req_name, st.session_state.inventory)


# =====================================================================
# CỔNG KẾT NỐI ENGINE GỢI Ý MÓN ĂN
# =====================================================================
@st.cache_data(ttl=60, show_spinner=False)
def _cached_recipes() -> list:
    try:
        return list(load_json_data()[2])
    except Exception:
        return []


def generate_meal_recommendation(inventory: list, meal_goal: str, T: int = 3) -> dict:
    recipes_db = _cached_recipes()
    if not recipes_db:
        return {
            "status": "NO_RECIPES",
            "reason": "Chưa tải được công thức nào" + ("" if ENGINE_OK else " (src/engine.py chưa nối được)") + ".",
            "suggestion": "Kiểm tra file data/recipes.json và module src/engine.py.",
        }

    filtered_recipes = list(recipes_db)
    if "nhanh gọn" in meal_goal.lower():
        fast = [
            r for r in filtered_recipes
            if int(r.get("prep_time_min", r.get("prep_time", 30))) <= 20
        ]
        if fast:
            filtered_recipes = fast
    elif "thanh đạm" in meal_goal.lower():
        bad_tags = {"gout", "high_purine", "chien", "ran"}
        light = [
            r for r in filtered_recipes
            if not bad_tags & {normalize_name(t) for t in list(r.get("risk_tags", [])) + list(r.get("tags", []))}
        ]
        if light:
            filtered_recipes = light

    eng_items = [to_engine_item(x) for x in inventory]
    eng_members = build_universal_members()

    res = plan_meals(eng_items, eng_members, filtered_recipes, T=T)

    if res.get("status") != "OK":
        return res

    def _find_matched_recipe(dish_name) -> dict:
        """FIX 2: tra công thức theo tên đã chuẩn hóa thay vì so chuỗi tuyệt đối.
        Trước đây khi dish_name của engine lệch nhẹ (hoa/thường, dấu, khoảng trắng)
        so với data/recipes.json thì matched rỗng -> danh sách nguyên liệu rỗng
        -> nút 'Nấu món này ngay' không trừ được món nào và không ghi nhận thống kê."""
        key_norm = _local_normalize(dish_name)
        key_fold = _fold(dish_name)
        if not key_norm:
            return {}
        for r in recipes_db:
            if key_fold and _fold(r.get("name", "")) == key_fold:
                return r
        for r in recipes_db:
            if _local_normalize(r.get("name", "")) == key_norm:
                return r
        for r in recipes_db:
            rn = _local_normalize(r.get("name", ""))
            if rn and (key_norm in rn or rn in key_norm):
                return r
        return {}

    def _parse_ings(req_list) -> list:
        ings = []
        for req in req_list or []:
            if isinstance(req, dict):
                nm = str(req.get("name", "")).strip()
                if not nm:
                    continue
                try:
                    qty = float(req.get("amount", req.get("qty", req.get("quantity", 1.0))))
                except (TypeError, ValueError):
                    qty = 1.0
                ings.append({
                    "name": nm,
                    "use_qty": qty,
                    "unit": str(req.get("unit", "phần")).strip() or "phần",
                })
            elif isinstance(req, str) and req.strip():
                ings.append({"name": req.strip(), "use_qty": 1.0, "unit": "phần"})
        return ings

    ui_recipes = []
    for meal in res.get("schedule", []):
        matched = _find_matched_recipe(meal.get("dish_name", ""))

        rescued_list = meal.get("rescued_ingredients", [])
        rescued_str = ", ".join(rescued_list) if isinstance(rescued_list, list) and rescued_list else "Không có sẵn"
        missing_list = meal.get("missing_ingredients", [])
        missing_str = ", ".join(missing_list) if isinstance(missing_list, list) and missing_list else "Đủ nguyên liệu"

        # FIX 2b: đọc nguyên liệu từ nhiều tên key phổ biến của recipes.json
        ings = _parse_ings(
            matched.get("req")
            or matched.get("ingredients")
            or matched.get("nguyen_lieu")
            or []
        )
        if not ings:
            # FIX 2c: dự phòng từ chính dữ liệu bữa ăn mà engine trả về
            ings = _parse_ings(
                meal.get("ingredients") or meal.get("used_ingredients") or meal.get("req") or []
            )
        if not ings:
            # FIX 2d: dự phòng cuối - dùng danh sách nguyên liệu được "giải cứu" của bữa ăn
            rescued_raw = meal.get("rescued_ingredients", [])
            rescued_names = rescued_raw if isinstance(rescued_raw, list) else [str(rescued_raw)]
            ings = _parse_ings([
                str(n) for n in rescued_names
                if str(n).strip() and _fold(n) != "không có sẵn"
            ])
        if not ings:
            # FIX 6b: thẻ món không bao giờ hiện trống — nếu mọi nguồn đều rỗng thì
            # liệt kê ít nhất các nguyên liệu engine báo thiếu (để người dùng biết cần mua gì).
            ings = _parse_ings([
                str(n) for n in missing_list
                if str(n).strip() and _fold(n) != "không có sẵn"
            ])

        # FIX 6: đánh dấu từng nguyên liệu ĐÃ CÓ trong tủ (✅) hay CHƯA CÓ (🛒 cần mua),
        # dùng đúng bộ so khớp của việc trừ tồn kho (_best_inventory_match) nên dấu hiệu
        # trên thẻ món luôn khớp với số món thực sự được trừ khi bấm "Nấu món này ngay".
        for ing in ings:
            hit = _best_inventory_match(ing["name"], inventory)
            ing["available"] = hit is not None
            ing["inv_name"] = str(hit.get("name", "")) if hit else ""
        missing_ings = [x["name"] for x in ings if not x.get("available")]

        raw_steps = matched.get("steps") or f"Sơ chế nguyên liệu sạch và chế biến món {meal.get('dish_name', '')} chín kỹ. (Cần mua thêm: {missing_str})"
        if isinstance(raw_steps, list):
            steps_text = " → ".join(map(str, raw_steps))
            steps_list = [str(s) for s in raw_steps]
        else:
            steps_text = str(raw_steps)
            steps_list = [steps_text]

        opt_list = meal.get("optional_ingredients", [])
        opt_str = ", ".join(opt_list) if isinstance(opt_list, list) and opt_list else "Gia vị cơ bản"

        ui_recipes.append({
            "title": f"Bữa {meal.get('meal_index', 1)}: {meal.get('dish_name', 'Món ăn')}",
            "raw_dish_name": meal.get("dish_name", "Món ăn"),
            "meal_no": meal.get("meal_index", 0),
            "prep_time": f"{meal.get('prep_time_min', 20)} phút",
            "priority_note": f"Điểm Engine: {meal.get('score', 0)} · Giải cứu: {rescued_str}",
            "ingredients": ings,
            "missing_ings": missing_ings,
            "can_cook": not missing_ings,
            "have_count": len(ings) - len(missing_ings),
            "steps": steps_text,
            "raw_steps_list": steps_list,
            "blocked_note": f"Gia vị an toàn: {opt_str}",
        })

    # FIX 6c: ưu tiên món ĐỦ nguyên liệu — món còn thiếu chỉ được ghép vào chỗ trống
    # khi chưa đủ T bữa; món không có bất kỳ nguyên liệu nào trong tủ thì loại hẳn.
    # Nhờ vậy trang gợi ý không còn "ra món không có nguyên liệu trong tủ".
    cookable = [u for u in ui_recipes if u["can_cook"]]
    partial = [u for u in ui_recipes if not u["can_cook"] and u["have_count"] > 0]
    ui_recipes = cookable + partial[: max(0, int(T) - len(cookable))]

    return {
        "status": "OK",
        "recipes": ui_recipes,
        "expiry_alerts": res.get("expiry_alerts", []),
    }


def format_router_schedule(data: dict) -> str:
    """Hiển thị lịch bữa ăn do router/engine trả về (hỗ trợ cả 'order'/'cooking_time' lẫn 'meal_index'/'prep_time_min')."""
    lines = ["🎯 **GỢI Ý THỰC ĐƠN:**"]
    for m in data.get("schedule", []):
        idx = m.get("order", m.get("meal_index", ""))
        t = m.get("cooking_time") or (f"{m['prep_time_min']} phút" if m.get("prep_time_min") else "")
        rescued = m.get("rescued_ingredients", "")
        if isinstance(rescued, list):
            rescued = ", ".join(rescued)
        line = f"• 🍲 **Bữa {idx}: {m.get('dish_name', 'Món ăn')}**" + (f" ({t})" if t else "")
        if rescued:
            line += f"\n  ♻️ Giải cứu: {rescued}"
        if m.get("safety"):
            line += f"\n  🛡️ {m['safety']}"
        lines.append(line)
    return "\n".join(lines)


# =====================================================================
# CỔNG KẾT NỐI ENGINE HƯỚNG DẪN NẤU
# =====================================================================
def get_cooking_instructions(recipe: dict) -> dict:
    names = [x["name"] for x in recipe.get("ingredients", [])]
    main = ", ".join(names) if names else recipe.get("raw_dish_name", "nguyên liệu")
    raw_steps = recipe.get("raw_steps_list") or [recipe.get("steps", "Nấu chín kỹ.")]

    step_objs = [{"title": "Sơ chế", "detail": f"Rửa sạch, cắt nhỏ vừa ăn: {main}.", "timer_min": None}]
    for idx, st_detail in enumerate(raw_steps, start=1):
        step_objs.append({
            "title": f"Chế biến ({idx})",
            "detail": str(st_detail),
            "timer_min": 10 if idx == 1 else None,
        })
    step_objs.append({"title": "Hoàn thành", "detail": "Nếm lại, điều chỉnh vị rồi bày ra đĩa và dùng khi còn nóng.", "timer_min": None})

    return {
        "status": "OK",
        "servings": "2–3 người",
        "total_time": recipe.get("prep_time", "20 phút"),
        "ingredients": recipe.get("ingredients", []),
        "steps": step_objs,
        "tips": ["Ưu tiên sử dụng hết phần nguyên liệu sắp hết hạn đã được đánh dấu giải cứu."],
    }


# =====================================================================
# SESSION STATE & HÀNG ĐỢI TOAST
# =====================================================================
if "user_profile" not in st.session_state:
    st.session_state.user_profile = {
        "type": "Cá nhân",
        "name": "",
        "weight": 60.0,
        "allergies": [],
        "health_risks": [],
        "is_chay": False,
        "family_name": "",
        "members": [],
        "saved": False,
    }

if "inventory" not in st.session_state:
    _today = date.today()
    # Dữ liệu demo khớp Slide 8: cà chua (2 ngày), hành lá (1 ngày), đậu phụ (3 ngày), trứng (5 ngày)
    st.session_state.inventory = [
        {
            "name": "Cà chua", "quantity": 4.0, "unit": "quả",
            "expiry_date": _today + timedelta(days=2), "category": "Rau củ",
            "compartment": "Ngăn rau củ",
            "opened": False, "correct_compartment": True, "near_ethylene": False,
        },
        {
            "name": "Hành lá", "quantity": 1.0, "unit": "bó",
            "expiry_date": _today + timedelta(days=1), "category": "Rau củ",
            "compartment": "Ngăn rau củ",
            "opened": False, "correct_compartment": True, "near_ethylene": False,
        },
        {
            "name": "Đậu phụ", "quantity": 3.0, "unit": "bìa",
            "expiry_date": _today + timedelta(days=3), "category": "Đồ khô",
            "compartment": "Cửa tủ",
            "opened": False, "correct_compartment": True, "near_ethylene": False,
        },
        {
            "name": "Trứng", "quantity": 6.0, "unit": "quả",
            "expiry_date": _today + timedelta(days=5), "category": "Trứng",
            "compartment": "Ngăn mát",
            "opened": False, "correct_compartment": True, "near_ethylene": False,
        },
    ]

if "meal_history" not in st.session_state:
    st.session_state.meal_history = []

if "last_recommendation" not in st.session_state:
    st.session_state.last_recommendation = None

if "cooking_detail" not in st.session_state:
    st.session_state.cooking_detail = None

if "cook_session_id" not in st.session_state:
    st.session_state.cook_session_id = 0

if "chat_history" not in st.session_state:
    st.session_state.chat_history = []

if "pending_toasts" not in st.session_state:
    st.session_state.pending_toasts = []


def queue_toast(msg: str, icon: str = "✅", action_type: str | None = None, target_name: str = "", members=None):
    """Đưa thông báo vào session_state để không bị mất khi gọi st.rerun().
    action_type="add" sẽ kích hoạt thêm kiểm tra dị ứng (notify.py)."""
    st.session_state.pending_toasts.append({
        "msg": msg,
        "icon": icon,
        "action_type": action_type,
        "target_name": target_name,
        "members": members,
    })


# Phát toàn bộ thông báo đang chờ sau khi trang vừa rerun xong
if st.session_state.pending_toasts:
    for t_item in st.session_state.pending_toasts:
        st.toast(t_item["msg"], icon=t_item["icon"])
        if NOTIFY_OK and t_item["action_type"]:
            try:
                notify_action(t_item["action_type"], t_item["target_name"], t_item["members"])
            except Exception:
                pass
    st.session_state.pending_toasts.clear()


def item_effective_days(item) -> float:
    return effective_expiry(to_engine_item(item), t_curr=0.0)


def expiry_status(item):
    days = item_effective_days(item)
    w = urgency(days)
    if days <= 1.0:
        status = "🔴 Khẩn cấp"
    elif days <= 3.0:
        status = "🟡 Cần ăn sớm"
    else:
        status = "🟢 An toàn"
    return days, w, status


# Việc 4 (H.Huy, từ PR #11): xoá hồ sơ thành viên phải qua hộp xác nhận
@st.dialog("⚠️ Xác nhận xoá thành viên")
def confirm_delete_member(m_idx: int):
    m = st.session_state.user_profile["members"][m_idx]
    st.warning(
        f"Bạn chắc chắn muốn xoá vĩnh viễn hồ sơ **{m['name']}**? "
        "Thành viên này sẽ mất khỏi bộ lọc dị ứng và gợi ý món."
    )
    c1, c2 = st.columns(2)
    with c1:
        if st.button("🗑️ Xoá hẳn", type="primary", use_container_width=True):
            name = m["name"]
            del st.session_state.user_profile["members"][m_idx]
            st.toast(f"🗑️ Đã xoá hồ sơ '{name}'!", icon="👤")
            st.rerun()
    with c2:
        if st.button("Huỷ", use_container_width=True):
            st.rerun()


def all_allergies():
    p = st.session_state.user_profile
    if p["type"] == "Cá nhân":
        return set(p["allergies"])
    result = set()
    for m in p["members"]:
        result.update(m["allergies"])
    return result


def allergy_warnings():
    allergies = all_allergies() - {"Khác"}
    found = []
    for item in st.session_state.inventory:
        for a in sorted(allergies):
            hit = matches_allergen(item["name"], a)
            if a in ("Hải sản", "Cá") and item.get("category") == "Cá & hải sản":
                hit = True
            if hit:
                found.append((item["name"], a))
    return found


# =====================================================================
# HEADER TOÀN TRANG + BANNER + CHAT NL SIDEBAR
# =====================================================================
st.markdown("""
<div class="hero">
  <div>
    <h1>🥬 ChefGuard</h1>
    <p>Quản lý thực phẩm thông minh · Hạn chế lãng phí · Ăn uống an toàn</p>
  </div>
  <div class="hero-emoji">🥕🍅🥬🍋🥛</div>
</div>
""", unsafe_allow_html=True)

items = st.session_state.inventory
urgent = sum(expiry_status(x)[0] <= 1.0 for x in items)
soon = sum(1.0 < expiry_status(x)[0] <= 3.0 for x in items)
c1, c2, c3 = st.columns(3)
c1.metric("🥗 Thực phẩm trong tủ", f"{len(items)} món")
c2.metric("🔴 Cần xử lý khẩn cấp", f"{urgent} món")
c3.metric("🟡 Cần dùng sớm", f"{soon} món")

# Banner cảnh báo hết hạn (dùng hạn thực tế để khớp với bảng)
try:
    render_expiry_banners(st.session_state.inventory, eff_fn=item_effective_days)
except TypeError:  # notify.py bản gốc chưa có tham số eff_fn
    render_expiry_banners(st.session_state.inventory)

if not ENGINE_OK:
    # FIX VIỆC 4: thông báo trung lập — fallback demo vẫn chạy đầy đủ end-to-end
    st.sidebar.caption("⚙️ Đang dùng bộ dữ liệu demo nội bộ. Khi team merge `src/engine.py`, hệ thống tự chuyển sang engine thật.")
if _IMPORT_ERRORS:
    with st.sidebar.expander("Chi tiết module chưa nối"):
        for err in _IMPORT_ERRORS:
            st.caption(f"- {err}")

st.sidebar.title("🤖 Hỏi ChefGuard")
with st.sidebar.form("chat_form", clear_on_submit=True):
    chat_input = st.text_input(
        "Gõ câu lệnh:",
        placeholder="VD: hôm nay ăn gì, đói quá, gợi ý thực đơn...",
    )
    send_chat = st.form_submit_button("🚀 Gửi lệnh", use_container_width=True)

if send_chat and chat_input.strip():
    user_q = chat_input.strip()
    st.session_state.chat_history.append({"role": "user", "text": user_q})
    members_now = build_universal_members()

    if ChefGuardNLRouter is not None:
        router = ChefGuardNLRouter()
        resp = router.route_and_respond(
            query=user_q,
            inventory=[to_engine_item(x) for x in st.session_state.inventory],
            members=members_now,
            recipes=_cached_recipes() or None,
        )
        rtype = resp.get("type", "TEXT")
        if rtype == "ADD_ITEM" and resp.get("item"):
            new_item = normalize_router_item(resp["item"])
            st.session_state.inventory.append(new_item)
            queue_toast(
                f"Đã thêm {new_item['name']} ({new_item['quantity']:g} {new_item['unit']}) vào tủ lạnh!",
                "🥬", "add", new_item["name"], members_now,
            )
            st.session_state.chat_history.append({"role": "assistant", "text": resp.get("reply", "Đã thêm vào tủ lạnh.")})
        elif rtype in ("RECOMMEND", "RECOMMENDATION"):
            # Ưu tiên kết quả engine thật (có kiểm tra dị ứng); nếu chưa có dữ liệu công thức
            # thì hiển thị kết quả router trả về (kịch bản demo Slide 8).
            rec_data = generate_meal_recommendation(
                inventory=st.session_state.inventory,
                meal_goal="Ưu tiên giải cứu đồ sắp hết hạn",
                T=3,
            )
            router_data = resp.get("data") if isinstance(resp.get("data"), dict) else None
            if rec_data.get("status") == "SAFE_REFUSAL":
                st.session_state.last_recommendation = rec_data
                msg_txt = f"🛡️ **CHẶN AN TOÀN:** {rec_data.get('reason', '')}"
            elif rec_data.get("status") == "OK" and rec_data.get("recipes"):
                st.session_state.last_recommendation = rec_data
                lines = ["🎯 **GỢI Ý THỰC ĐƠN:**"] + [f"• 🍲 **{r['title']}** ({r['prep_time']})" for r in rec_data["recipes"]]
                msg_txt = "\n".join(lines)
            elif router_data and router_data.get("schedule"):
                msg_txt = format_router_schedule(router_data)
            else:
                st.session_state.last_recommendation = rec_data
                msg_txt = f"⚠️ {rec_data.get('reason', 'Chưa tìm thấy món phù hợp.')}"
            st.session_state.chat_history.append({"role": "assistant", "text": msg_txt})
        else:
            st.session_state.chat_history.append({"role": "assistant", "text": resp.get("reply", "Đã xử lý.")})
    else:
        st.session_state.chat_history.append({"role": "assistant", "text": "Module router chưa sẵn sàng."})
    st.rerun()

st.sidebar.markdown("---")
if not st.session_state.chat_history:
    # FIX VIỆC 1: empty state cho khung chat khi chưa có tin nhắn nào
    st.sidebar.info("🤖 ChefGuard sẵn sàng! Hỏi thử: 'hôm nay ăn gì' hoặc 'thêm 1 kg thịt bò'.")
for msg in reversed(st.session_state.chat_history[-3:]):
    if msg["role"] == "user":
        st.sidebar.info(f"🧑 {msg['text']}")
    else:
        st.sidebar.success(f"🤖 {msg['text']}")

profile_tab, fridge_tab, cook_tab, stats_tab = st.tabs([
    "👤 Hồ sơ người dùng",
    "🧊 ChefGuard",
    "🍳 Gợi ý nấu ăn",
    "📊 Thống kê"
])

# FIX VIỆC 1: giữ người dùng ở đúng tab sau các thao tác gây rerun
_focus = int(st.session_state.get("_focus_tab", -1))
if 0 <= _focus <= 3:
    st.session_state._focus_tab = -1
    components.html(
        f"""
<script>
(function() {{
  setTimeout(function() {{
    var tabs = window.parent.document.querySelectorAll('[role=tab]');
    if (tabs.length > {_focus}) {{
      tabs[{_focus}].click();
    }}
  }}, 120);
}})();
</script>
""",
        height=0,
    )


# =====================================================================
# TAB 1: HỒ SƠ NGƯỜI DÙNG
# =====================================================================
with profile_tab:
    st.subheader("Hồ sơ người dùng")
    st.caption("Thiết lập thông tin cá nhân hoặc gia đình, dị ứng và bệnh nền để hệ thống tự động bảo vệ.")
    profile = st.session_state.user_profile

    profile_type = st.radio(
        "Chế độ sử dụng",
        ["Cá nhân", "Gia đình"],
        horizontal=True,
        index=0 if profile["type"] == "Cá nhân" else 1
    )
    if profile_type != profile["type"]:
        profile["type"] = profile_type
        st.rerun()

    if profile_type == "Cá nhân":
        if not profile["saved"] and not profile["name"]:
            render_empty_state(
                "👤",
                "Chưa có thông tin hồ sơ cá nhân",
                "Hãy điền họ tên, cân nặng và các loại thực phẩm gây dị ứng bên dưới để hệ thống bảo vệ bạn."
            )

        with st.form("profile_form"):
            with cell("Họ và tên *"):
                name = st.text_input(
                    "Họ và tên",
                    value=profile["name"],
                    placeholder="Ví dụ: Nguyễn Văn Hoàng",
                    label_visibility="collapsed"
                )
            with cell("Cân nặng (kg)"):
                weight = st.number_input(
                    "Cân nặng (kg)",
                    min_value=1.0,
                    max_value=400.0,
                    value=float(profile["weight"]),
                    step=0.5,
                    label_visibility="collapsed"
                )
            with cell("Dị ứng thực phẩm"):
                allergies = st.multiselect(
                    "Dị ứng thực phẩm",
                    ALLERGY_OPTIONS,
                    default=profile["allergies"],
                    placeholder="Chọn các món gây dị ứng (nếu có)...",
                    label_visibility="collapsed"
                )
            with cell("Bệnh nền"):
                rev_risk = {v: k for k, v in HEALTH_RISK_OPTIONS.items()}
                def_risk = [rev_risk[r] for r in profile.get("health_risks", []) if r in rev_risk]
                sel_risks = st.multiselect(
                    "Bệnh nền",
                    list(HEALTH_RISK_OPTIONS.keys()),
                    default=def_risk,
                    placeholder="Chọn bệnh nền (nếu có)...",
                    label_visibility="collapsed"
                )
            with cell("Chế độ ăn"):
                is_chay = st.checkbox("Ăn chay (tự động loại thịt, cá, hải sản)", value=profile.get("is_chay", False))
            st.markdown('<div class="table-gap"></div>', unsafe_allow_html=True)
            save_profile = st.form_submit_button("💾 Lưu hồ sơ cá nhân", use_container_width=True)

        if save_profile:
            if not name.strip():
                st.error("⚠️ Lỗi nhập liệu: Vui lòng nhập Họ và tên trước khi lưu hồ sơ.")
            else:
                profile.update({
                    "name": name.strip(),
                    "weight": weight,
                    "allergies": allergies,
                    "health_risks": [HEALTH_RISK_OPTIONS[x] for x in sel_risks],
                    "is_chay": is_chay,
                    "saved": True
                })
                queue_toast(f"Đã lưu hồ sơ của {name.strip()}!", "✅")
                st.rerun()

        if profile["name"]:
            st.markdown("#### Thông tin hồ sơ đang áp dụng")
            a, b = st.columns(2)
            a.metric("Người dùng", profile["name"])
            b.metric("Cân nặng", f'{profile["weight"]:g} kg')

    else:
        family_name = st.text_input(
            "Tên gia đình",
            value=profile["family_name"],
            placeholder="Ví dụ: Gia đình anh Hoàng"
        )
        profile["family_name"] = family_name.strip()

        with st.expander("➕ Thêm thành viên gia đình", expanded=not profile["members"]):
            with st.form("member_form", clear_on_submit=True):
                with cell("Tên thành viên *"):
                    m_name = st.text_input(
                        "Tên thành viên",
                        placeholder="Ví dụ: Bé Minh",
                        label_visibility="collapsed"
                    )
                with cell("Vai trò"):
                    m_role = st.selectbox(
                        "Vai trò",
                        ["Bố", "Mẹ", "Con", "Ông", "Bà", "Khác"],
                        label_visibility="collapsed"
                    )
                with cell("Cân nặng (kg)"):
                    m_weight = st.number_input(
                        "Cân nặng (kg)",
                        min_value=1.0,
                        max_value=400.0,
                        value=50.0,
                        step=0.5,
                        label_visibility="collapsed"
                    )
                with cell("Dị ứng"):
                    m_allergies = st.multiselect(
                        "Dị ứng",
                        ALLERGY_OPTIONS,
                        placeholder="Chọn dị ứng của thành viên...",
                        label_visibility="collapsed"
                    )
                with cell("Bệnh nền"):
                    m_risks = st.multiselect(
                        "Bệnh nền",
                        list(HEALTH_RISK_OPTIONS.keys()),
                        placeholder="Chọn bệnh nền...",
                        label_visibility="collapsed"
                    )
                with cell("Chế độ ăn"):
                    m_chay = st.checkbox("Thành viên ăn chay")
                st.markdown('<div class="table-gap"></div>', unsafe_allow_html=True)
                add_member = st.form_submit_button("➕ Thêm thành viên", use_container_width=True)

            if add_member:
                if not m_name.strip():
                    st.error("⚠️ Lỗi nhập liệu: Tên thành viên không được để trống.")
                else:
                    profile["members"].append({
                        "name": m_name.strip(),
                        "role": m_role,
                        "weight": m_weight,
                        "allergies": m_allergies,
                        "health_risks": [HEALTH_RISK_OPTIONS[x] for x in m_risks],
                        "is_chay": m_chay,
                    })
                    queue_toast(f"Đã thêm thành viên {m_name.strip()}!", "👨‍👩‍👧‍👦")
                    st.rerun()

        if not profile["members"]:
            render_empty_state(
                "👨‍👩‍👧‍👦",
                "Chưa có thành viên nào trong hồ sơ gia đình",
                "Hãy mở khung 'Thêm thành viên gia đình' phía trên để khai báo dị ứng cho từng người."
            )
        else:
            st.markdown("#### Danh sách thành viên")
            a, b = st.columns(2)
            a.metric("Tên gia đình", profile["family_name"] or "Gia đình của bạn")
            b.metric("Tổng thành viên", f'{len(profile["members"])} người')

            risk_lbl = {"gout": "Gout", "tieu_duong": "Tiểu đường"}
            member_df = pd.DataFrame([{
                "Tên": m["name"],
                "Vai trò": m["role"],
                "Cân nặng (kg)": m["weight"],
                "Dị ứng": ", ".join(m["allergies"]) or "Không có",
                "Bệnh nền": ", ".join(risk_lbl.get(r, r) for r in m.get("health_risks", [])) or "Không",
            } for m in profile["members"]])
            st.markdown(html_table(member_df), unsafe_allow_html=True)

            labels = [f'{m["name"]} ({m["role"]})' for m in profile["members"]]
            col_sel, col_del = st.columns([3, 1])
            with col_sel:
                chosen_member = st.selectbox("Chọn thành viên muốn xóa", labels, label_visibility="collapsed")
            with col_del:
                if st.button("🗑️ Xóa thành viên", use_container_width=True):
                    confirm_delete_member(labels.index(chosen_member))

    st.markdown("**Danh sách dị ứng đang được bảo vệ**" + (" (gộp cả gia đình)" if profile_type == "Gia đình" else ""))
    current_allergies = sorted(all_allergies())
    if current_allergies:
        st.markdown(
            "".join(f'<span class="allergy-tag">⚠️ {escape(x)}</span>' for x in current_allergies),
            unsafe_allow_html=True
        )
        st.warning("Hệ thống sẽ tự động cảnh báo và loại trừ các nguyên liệu này khi gợi ý món ăn.")
    else:
        st.info("Chưa có dị ứng nào được khai báo.")


# =====================================================================
# TAB 2: TỦ LẠNH THÔNG MINH
# =====================================================================
with fridge_tab:
    st.subheader("ChefGuard")
    st.caption("Quản lý thực phẩm và tính hạn sử dụng thực tế theo điều kiện bảo quản.")

    with st.expander("➕ Thêm thực phẩm mới vào tủ", expanded=len(st.session_state.inventory) == 0):
        with st.form("add_food_form", clear_on_submit=True):
            with cell("Tên thực phẩm *"):
                food_name = st.text_input(
                    "Tên thực phẩm",
                    placeholder="Ví dụ: Trứng gà, Tôm sú, Rau cải...",
                    label_visibility="collapsed"
                )
            with cell("Số lượng *"):
                quantity = st.number_input(
                    "Số lượng",
                    min_value=0.1,
                    value=1.0,
                    step=0.5,
                    label_visibility="collapsed"
                )
            with cell("Đơn vị"):
                unit = st.selectbox(
                    "Đơn vị",
                    ["cái", "quả", "hộp", "gói", "kg", "gram", "lít", "chai", "bó", "củ", "bìa", "phần"],
                    label_visibility="collapsed"
                )
            with cell("Danh mục"):
                category = st.selectbox("Danh mục", CATEGORIES, label_visibility="collapsed")
            with cell("Hạn sử dụng"):
                expiry_date = st.date_input(
                    "Hạn sử dụng",
                    value=date.today() + timedelta(days=5),
                    label_visibility="collapsed"
                )
            with cell("Điều kiện bảo quản"):
                # Issue #24: form Thêm dùng đúng bộ trường của form Sửa (có "Ngăn để").
                # Hệ thống tự đối chiếu ngăn chuẩn theo danh mục, người dùng không phải tự đoán.
                add_comp = st.selectbox(
                    "Ngăn để",
                    COMPARTMENTS,
                    index=COMPARTMENTS.index(suggested_compartment(category)),
                    label_visibility="collapsed",
                )
                c_op, c_et = st.columns(2)
                opened = c_op.checkbox("Đã mở nắp / cắt", value=False)
                near_ethylene = c_et.checkbox("Để cạnh chuối/táo", value=False)
                correct_compartment = compartment_is_correct(category, add_comp)
                st.caption(
                    "Ngăn chuẩn theo danh mục: "
                    + ", ".join(f"{c} → {suggested_compartment(c)}" for c in ("Rau củ", "Thịt", "Sữa & chế phẩm", "Đồ khô"))
                    + ". Hệ thống tự chấm đúng/sai ngăn khi lưu."
                )
            st.markdown('<div class="table-gap"></div>', unsafe_allow_html=True)
            add_food = st.form_submit_button("➕ Thêm vào tủ lạnh", use_container_width=True)

        if add_food:
            if not food_name.strip():
                st.error("⚠️ Lỗi nhập liệu: Bạn chưa nhập tên thực phẩm.")
            elif quantity <= 0:
                st.error("⚠️ Lỗi nhập liệu: Số lượng phải lớn hơn 0.")
            else:
                st.session_state.inventory.append({
                    "name": food_name.strip(),
                    "quantity": quantity,
                    "unit": unit,
                    "expiry_date": expiry_date,
                    "category": category,
                    "compartment": add_comp,
                    "opened": opened,
                    "correct_compartment": correct_compartment,
                    "near_ethylene": near_ethylene,
                })
                queue_toast(
                    f"Đã thêm {food_name.strip()} ({quantity:g} {unit}) vào tủ lạnh!",
                    "🥬",
                    "add",
                    food_name.strip(),
                    build_universal_members(),
                )
                st.rerun()

    warnings = allergy_warnings()
    if warnings:
        text = ", ".join(f"{n} (dị ứng {a})" for n, a in warnings)
        st.error(f"⚠️ Cảnh báo dị ứng: Trong tủ đang có {text}.")

    if not st.session_state.inventory:
        render_empty_state(
            "🧊",
            "Tủ lạnh hiện đang trống",
            "Chưa có thực phẩm nào được lưu. Hãy mở khung 'Thêm thực phẩm mới vào tủ' ở trên để bắt đầu quản lý."
        )
    else:
        st.markdown("""
        <div class="legend">
          <span class="legend-red">🔴 Hạn thực tế ≤ 1 ngày: Khẩn cấp</span>
          <span class="legend-yellow">🟡 Hạn thực tế 1–3 ngày: Cần ăn sớm</span>
          <span class="legend-green">🟢 Hạn thực tế &gt; 3 ngày: An toàn</span>
        </div>
        """, unsafe_allow_html=True)

        fcol, scol = st.columns([1, 2])
        with fcol:
            status_filter = st.selectbox("Lọc theo trạng thái", ["Tất cả", "🔴 Khẩn cấp", "🟡 Cần ăn sớm", "🟢 An toàn"])
        with scol:
            search_text = st.text_input("Tìm kiếm thực phẩm", placeholder="Nhập tên món cần tìm...")

        rows = []
        for i, item in enumerate(st.session_state.inventory):
            days, w_score, status = expiry_status(item)
            if days < 0:
                remaining = f"Quá hạn {abs(days):.1f} ngày"
            elif days < 0.05:
                remaining = "Hết hạn hôm nay"
            else:
                remaining = f"{days:.1f} ngày (w={w_score:.2f})"
            rows.append({
                "ID": i,
                "Thực phẩm": f'{food_emoji(item)} {item["name"]}',
                "Danh mục": item.get("category", "Khác"),
                "Số lượng": item["quantity"],
                "Đơn vị": item["unit"],
                "Hạn bao bì": item["expiry_date"].strftime("%d/%m/%Y"),
                "Hạn thực tế": remaining,
                "Ngăn để": item.get("compartment") or suggested_compartment(item.get("category", "Khác")),
                "Trạng thái": status,
            })

        df = pd.DataFrame(rows)
        filtered = df.copy()
        if status_filter != "Tất cả":
            filtered = filtered[filtered["Trạng thái"] == status_filter]
        if search_text.strip():
            filtered = filtered[
                filtered["Thực phẩm"].str.contains(search_text.strip(), case=False, na=False, regex=False)
            ]

        if filtered.empty:
            st.info("Không tìm thấy thực phẩm khớp với bộ lọc hiện tại.")
        else:
            shown = filtered.drop(columns=["ID"])
            bg = {"🔴 Khẩn cấp": "#FEE2E2", "🟡 Cần ăn sớm": "#FEF3C7", "🟢 An toàn": "#DCFCE7"}
            st.markdown(html_table(shown, [bg.get(x, "#FFFFFF") for x in shown["Trạng thái"]]), unsafe_allow_html=True)

        st.markdown("#### Sửa món trong tủ")
        edit_choices = {
            f'{x["name"]} — {x["quantity"]:g} {x["unit"]} (hạn {x["expiry_date"].strftime("%d/%m/%Y")})': i
            for i, x in enumerate(st.session_state.inventory)
        }
        chosen_edit = st.selectbox("Chọn món muốn sửa", list(edit_choices.keys()), key="food_edit_pick")
        editing = st.session_state.inventory[edit_choices[chosen_edit]]
        with st.form("edit_food_form"):
            with cell("Tên thực phẩm"):
                f_name = st.text_input("Tên thực phẩm", value=editing["name"], label_visibility="collapsed")
            with cell("Số lượng"):
                f_qty = st.number_input("Số lượng", min_value=0.1, value=float(editing["quantity"]),
                                        step=0.5, label_visibility="collapsed")
            with cell("Đơn vị"):
                f_unit = st.selectbox("Đơn vị",
                                      ["cái", "quả", "hộp", "gói", "kg", "gram", "lít", "chai", "bó", "củ", "bìa", "phần"],
                                      index=(["cái", "quả", "hộp", "gói", "kg", "gram", "lít", "chai", "bó", "củ", "bìa", "phần"].index(editing["unit"])
                                             if editing["unit"] in ["cái", "quả", "hộp", "gói", "kg", "gram", "lít", "chai", "bó", "củ", "bìa", "phần"] else 0),
                                      label_visibility="collapsed")
            with cell("Danh mục"):
                f_cat = st.selectbox("Danh mục", CATEGORIES,
                                     index=CATEGORIES.index(editing["category"]) if editing["category"] in CATEGORIES else 0,
                                     label_visibility="collapsed")
            with cell("Hạn sử dụng"):
                f_exp = st.date_input("Hạn sử dụng", value=editing["expiry_date"], label_visibility="collapsed")
            with cell("Ngăn để"):
                # Issue #24: form Sửa giữ đủ trạng thái bảo quản như form Thêm
                f_comp = st.selectbox("Ngăn để", COMPARTMENTS,
                                      index=COMPARTMENTS.index(editing.get("compartment") or suggested_compartment(f_cat))
                                      if (editing.get("compartment") or suggested_compartment(f_cat)) in COMPARTMENTS else 0,
                                      label_visibility="collapsed")
                e_op, e_et = st.columns(2)
                f_opened = e_op.checkbox(
                    "Đã mở nắp / cắt",
                    value=bool(editing.get("opened", False)),
                    key=f"edit_opened_{edit_choices[chosen_edit]}",
                )
                f_near_eth = e_et.checkbox(
                    "Để cạnh chuối/táo",
                    value=bool(editing.get("near_ethylene", False)),
                    key=f"edit_eth_{edit_choices[chosen_edit]}",
                )
                f_correct = compartment_is_correct(f_cat, f_comp)
                st.caption(
                    "Ngăn chuẩn theo danh mục: "
                    + ", ".join(f"{c} → {suggested_compartment(c)}" for c in ("Rau củ", "Thịt", "Sữa & chế phẩm", "Đồ khô"))
                    + ". Hệ thống tự chấm đúng/sai ngăn khi lưu."
                )
            st.markdown('<div class="table-gap"></div>', unsafe_allow_html=True)
            save_food = st.form_submit_button("💾 Lưu thay đổi", use_container_width=True)
        if save_food:
            if not f_name.strip():
                st.error("⚠️ Lỗi nhập liệu: Bạn chưa nhập tên thực phẩm.")
            else:
                editing.update({"name": f_name.strip(), "quantity": f_qty, "unit": f_unit,
                                "expiry_date": f_exp, "category": f_cat,
                                "compartment": f_comp,
                                "opened": f_opened,
                                "near_ethylene": f_near_eth,
                                "correct_compartment": f_correct})
                queue_toast(f"Đã cập nhật {f_name.strip()}!", "✏️", "update", f_name.strip())
                st.rerun()

        st.markdown("#### Xử lý thực phẩm trong tủ")
        choices = {
            f'{x["name"]} — {x["quantity"]:g} {x["unit"]} (hạn {x["expiry_date"].strftime("%d/%m/%Y")})': i
            for i, x in enumerate(st.session_state.inventory)
        }
        chosen = st.selectbox("Chọn thực phẩm cần xử lý", list(choices.keys()))
        b_del, b_waste = st.columns(2)
        with b_del:
            if st.button("🗑️ Xóa khỏi tủ (nhập nhầm)", use_container_width=True):
                removed = st.session_state.inventory.pop(choices[chosen])
                queue_toast(f"Đã xóa {removed['name']} khỏi tủ.", "🗑️")
                st.rerun()
        with b_waste:
            if st.button("⚠️ Đánh dấu bỏ hỏng (hết hạn)", use_container_width=True):
                wasted = st.session_state.inventory.pop(choices[chosen])
                st.session_state.meal_history.append({
                    "date": date.today(),
                    "meal_name": f"Bỏ hỏng: {wasted['name']}",
                    "used_count": 0,
                    "wasted_count": 1
                })
                queue_toast(f"Đã ghi nhận bỏ hỏng 1 món ({wasted['name']}) vào Thống kê.", "⚠️")
                st.rerun()


# =====================================================================
# TAB 3: GỢI Ý NẤU ĂN
# =====================================================================
with cook_tab:
    st.subheader("Gợi ý nấu ăn thông minh")
    st.caption("Hệ thống ưu tiên giải cứu thực phẩm sắp hết hạn và tự động loại trừ các thành phần gây dị ứng.")

    if not ENGINE_OK:
        # FIX VIỆC 1: bỏ cảnh báo kỹ thuật to màu — fallback demo đã chạy được end-to-end,
        # trạng thái module chỉ hiển thị gọn ở thanh bên.
        st.caption("⚙️ Đang dùng bộ dữ liệu demo nội bộ — engine thật sẽ tự được dùng khi kết nối thành công.")

    cooking = st.session_state.cooking_detail
    if cooking is not None:
        data = cooking["data"]
        cook_id = cooking.get("session_id", 0)
        used_n = cooking.get("used_count", 0)
        used_details = cooking.get("used_details", [])
        if used_n > 0:
            st.success(f"🎉 Đã ghi nhận bữa nấu! Đã trừ {used_n} nguyên liệu khỏi tủ và cập nhật sang tab Thống kê.")
            # FIX 3: hiển thị chi tiết từng nguyên liệu đã trừ để người dùng kiểm chứng
            if used_details:
                st.markdown("**Nguyên liệu đã trừ khỏi tủ lạnh:**")
                for d in used_details:
                    st.markdown(
                        f"- {d['name']}: −{d['deducted']:g} {d['unit']}"
                        f" → còn lại {d['remaining']:g} {d['unit']}"
                    )
        else:
            st.info("ℹ️ Món ăn này không dùng nguyên liệu nào đang có sẵn trong tủ lạnh (0 món được trừ).")
            # FIX 3b: nếu trừ 0 món, cho biết công thức cần gì để người dùng đối chiếu
            if data.get("status") == "OK" and data.get("ingredients"):
                needed_txt = ", ".join(
                    f"{x['name']} ({x['use_qty']:g} {x['unit']})" for x in data["ingredients"]
                )
                st.caption(
                    f"🧺 Công thức cần: {needed_txt}. "
                    "Hãy so sánh với tên thực phẩm trong tab 'ChefGuard' để hệ thống nhận diện được."
                )
        st.subheader(f"👩‍🍳 {cooking['title']}")
        if data.get("status") != "OK":
            st.error(data.get("reason", "Không lấy được hướng dẫn nấu cho món này."))
        else:
            st.caption(f"⏱️ Tổng thời gian: {data.get('total_time', '—')} · 👥 Khẩu phần: {data.get('servings', '—')}")
            st.markdown("**🧺 Nguyên liệu**")
            for x in data.get("ingredients", []):
                # FIX 6: giữ dấu ✅/🛒 từ thẻ gợi ý để người dùng biết món nào có trong tủ
                mark = "✅" if x.get("available") else "🛒"
                suffix = "" if x.get("available") else " (chưa có trong tủ)"
                st.markdown(f"- {mark} {x['name']}: {x['use_qty']:g} {x['unit']}{suffix}")
            st.markdown("**📋 Các bước thực hiện**")
            for i, step in enumerate(data.get("steps", []), start=1):
                timer = f" · ⏲️ {step['timer_min']} phút" if step.get("timer_min") else ""
                st.checkbox(f"Bước {i}: {step['title']}{timer}", key=f"step_{cook_id}_{i}_{cooking['title']}")
                st.markdown(f"<div style='margin:-0.4rem 0 0.8rem 1.8rem;'>{escape(str(step['detail']))}</div>", unsafe_allow_html=True)
            for tip in data.get("tips", []):
                st.info(f"💡 {tip}")
        if st.button("⬅️ Xong, quay lại gợi ý món", type="primary"):
            st.session_state.cooking_detail = None
            st.rerun()
    else:
        col_goal, col_t, col_btn = st.columns([2, 1, 1])
        with col_goal:
            meal_goal = st.selectbox(
                "Mục tiêu bữa ăn",
                ["Ưu tiên giải cứu đồ sắp hết hạn", "Bữa ăn nhanh gọn (≤ 20 phút)", "Thanh đạm, ít dầu mỡ"]
            )
        with col_t:
            num_meals_T = st.number_input("Số bữa (T)", min_value=1, max_value=7, value=3, step=1)
        with col_btn:
            st.markdown('<div style="height: 1.75rem;"></div>', unsafe_allow_html=True)
            run_suggest = st.button("✨ Tạo gợi ý món ăn", type="primary", use_container_width=True)

        if run_suggest:
            st.session_state.last_recommendation = generate_meal_recommendation(
                inventory=st.session_state.inventory,
                meal_goal=meal_goal,
                T=int(num_meals_T),
            )

        rec = st.session_state.last_recommendation
        if rec is None:
            render_empty_state(
                "🍳",
                "Sẵn sàng gợi ý thực đơn từ tủ lạnh của bạn",
                "Nhấn nút 'Tạo gợi ý món ăn' màu xanh phía trên để hệ thống phân tích nguyên liệu và kiểm tra an toàn dị ứng."
            )
        elif rec.get("status") != "OK":
            render_recommendation_problem(rec)
        else:
            for alert_msg in rec.get("expiry_alerts", []):
                st.warning(alert_msg)

            recipes = rec.get("recipes", [])
            if not recipes:
                render_empty_state(
                    "🥗",
                    "Chưa tìm thấy công thức phù hợp",
                    "Hãy bổ sung thêm nguyên liệu vào tủ lạnh để nhận được nhiều gợi ý hơn."
                )
            else:
                # FIX 6d: đánh dấu lại theo tồn kho HIỆN TẠI lúc render (dùng đúng bộ
                # so khớp của việc trừ tồn kho find_inventory_for_requirement) — dấu
                # ✅/🛒 luôn phản ánh đúng tủ lạnh, kể cả khi người dùng vừa thêm/xóa món.
                any_cookable = False
                for r in recipes:
                    for x in r["ingredients"]:
                        x["available"] = find_inventory_for_requirement(str(x.get("name", ""))) is not None
                    r["missing_ings"] = [x["name"] for x in r["ingredients"] if not x["available"]]
                    r["can_cook"] = not r["missing_ings"]
                    if r["can_cook"]:
                        any_cookable = True
                if recipes and not any_cookable:
                    st.warning(
                        "⚠️ Tủ lạnh hiện chưa đủ nguyên liệu trọn vẹn cho món nào. "
                        "Các gợi ý dưới đây còn thiếu phần đánh dấu 🛒 — hãy bổ sung rồi bấm "
                        "'Tạo gợi ý món ăn' lại để nhận món nấu được ngay."
                    )
                for idx, r in enumerate(recipes):
                    # FIX 6: từng nguyên liệu có dấu ✅ (đã có trong tủ) / 🛒 (cần mua thêm)
                    ing_parts = []
                    for x in r["ingredients"]:
                        mark = "✅" if x.get("available") else "🛒"
                        suffix = "" if x.get("available") else " (chưa có trong tủ)"
                        ing_parts.append(f"{mark} {x['name']} ({x['use_qty']:g} {x['unit']}){suffix}")
                    ing_text = ", ".join(ing_parts) or "Theo công thức chuẩn"
                    steps_str = " → ".join(map(str, r["steps"])) if isinstance(r["steps"], list) else str(r["steps"])
                    gia_vi_line = f'<p style="margin:0.35rem 0 0; color:#166534; font-size:0.9rem;">🛡️ {escape(str(r["blocked_note"]))}</p>'
                    if r.get("can_cook", True):
                        status_line = (
                            '<p style="margin:0.35rem 0 0; color:#166534; font-size:0.9rem;">'
                            '✅ <strong>Đủ nguyên liệu trong tủ</strong> — nấu được ngay, hệ thống sẽ tự trừ đúng các món ✅.</p>'
                        )
                    else:
                        miss_txt = escape(", ".join(r.get("missing_ings", [])) or "một số nguyên liệu")
                        status_line = (
                            '<p style="margin:0.35rem 0 0; color:#b45309; font-size:0.9rem;">'
                            f'🛒 <strong>Cần mua thêm:</strong> {miss_txt}. Món này vẫn nấu được — hệ thống chỉ trừ phần đang có trong tủ.</p>'
                        )
                    st.markdown(f"""
                    <div class="recipe-card">
                      <h4>🍽️ {escape(str(r['title']))}{' 🛒' if not r.get('can_cook', True) else ''}</h4>
                      <div class="recipe-meta">⏱️ Thời gian: <strong>{escape(str(r['prep_time']))}</strong> · 🎯 {escape(str(r['priority_note']))}</div>
                      <p style="margin:0.35rem 0;"><strong>Nguyên liệu sử dụng:</strong> {escape(ing_text)}</p>
                      <p style="margin:0.35rem 0;"><strong>Cách làm nhanh:</strong> {escape(steps_str)}</p>
                      {status_line}
                      {gia_vi_line}
                    </div>
                    """, unsafe_allow_html=True)

                    if st.button(f"✅ Nấu món này ngay ({r['title']})", key=f"cook_btn_{idx}", type="primary"):
                        used_items_count = 0
                        used_details = []
                        for req_ing in r["ingredients"]:
                            req_name = str(req_ing.get("name", "")).strip()
                            if not _local_normalize(req_name):
                                continue
                            # FIX 4: tự so khớp (không phụ thuộc name_matches của engine)
                            # và chọn món tồn kho khớp TỐT NHẤT rồi mới trừ
                            inv_item = find_inventory_for_requirement(req_name)
                            if inv_item is None:
                                continue
                            before_q = float(inv_item.get("quantity", 0.0))
                            deduct_inventory_quantity(
                                inv_item,
                                float(req_ing.get("use_qty", 1.0)),
                                str(req_ing.get("unit", "phần")),
                            )
                            after_q = float(inv_item.get("quantity", 0.0))
                            used_items_count += 1
                            used_details.append({
                                "name": str(inv_item.get("name", "?")),
                                "deducted": round(before_q - after_q, 2),
                                "unit": str(inv_item.get("unit", "")),
                                "remaining": round(after_q, 2),
                            })
                        # FIX 4b: lọc tồn kho an toàn hơn (không KeyError khi thiếu quantity)
                        st.session_state.inventory = [
                            x for x in st.session_state.inventory
                            if float(x.get("quantity", 0.0)) > 0
                        ]

                        st.session_state.meal_history.append({
                            "date": date.today(),
                            "meal_name": r["title"],
                            "used_count": used_items_count,
                            "wasted_count": 0
                        })
                        st.session_state.cook_session_id += 1
                        st.session_state.cooking_detail = {
                            "title": r["title"],
                            "session_id": st.session_state.cook_session_id,
                            "used_count": used_items_count,
                            "used_details": used_details,
                            "data": get_cooking_instructions(r),
                        }
                        st.session_state.last_recommendation = None
                        # FIX VIỆC 1: sau khi nấu, ép UI quay lại tab Gợi ý nấu ăn
                        # để người dùng thấy ngay màn hình "Đã trừ..." (tab Streamlit
                        # bị reset về tab đầu sau rerun khi nội dung tab thay đổi mạnh)
                        st.session_state._focus_tab = 2
                        queue_toast(f"Đã nấu {r['title']} (giải cứu {used_items_count} nguyên liệu)!", "🍳")
                        st.rerun()


# =====================================================================
# TAB 4: THỐNG KÊ
# =====================================================================
with stats_tab:
    st.subheader("Thống kê tiêu thụ & chống lãng phí")
    st.caption("Dữ liệu được cập nhật tự động mỗi khi bạn nấu ăn qua Gợi ý hoặc đánh dấu thực phẩm bỏ hỏng.")

    history = st.session_state.meal_history
    if not history:
        render_empty_state(
            "📊",
            "Chưa có dữ liệu thống kê bữa ăn",
            "Bạn chưa nấu bữa nào qua gợi ý. Hãy sang tab 'Gợi ý nấu ăn', chọn một món và bấm 'Nấu món này ngay' để xem biểu đồ hoạt động."
        )
    else:
        total_used = sum(h["used_count"] for h in history)
        total_wasted = sum(h["wasted_count"] for h in history)
        total_all = total_used + total_wasted
        save_rate = (total_used / total_all * 100) if total_all > 0 else 100.0

        m1, m2, m3 = st.columns(3)
        m1.metric("✅ Tổng món đã dùng", f"{total_used} món")
        m2.metric("🗑️ Tổng món bỏ hỏng", f"{total_wasted} món")
        m3.metric("🌿 Tỷ lệ tiết kiệm", f"{save_rate:.0f}%")

        st.markdown("#### Biểu đồ số món đã dùng & bỏ hỏng trong tuần (T2 – CN)")
        today_s = date.today()
        monday = today_s - timedelta(days=today_s.weekday())
        week_dates = [monday + timedelta(days=i) for i in range(7)]

        chart_rows = []
        for idx_d, d in enumerate(week_dates):
            label = f"{DAYS_VN[idx_d]} ({d.strftime('%d/%m')})"
            chart_rows.append({
                "Ngày trong tuần": label,
                "Món đã dùng": sum(h["used_count"] for h in history if h["date"] == d),
                "Món bỏ hỏng": sum(h["wasted_count"] for h in history if h["date"] == d),
            })

        chart_df = pd.DataFrame(chart_rows).set_index("Ngày trong tuần")
        # Issue #22: st.bar_chart sắp trục x theo alphabet nên "CN (22/11)" nhảy lên đầu.
        # Vẽ bằng Altair với sort cố định để trục luôn đúng thứ tự T2 -> CN.
        week_order = [f"{DAYS_VN[i]} ({d.strftime('%d/%m')})" for i, d in enumerate(week_dates)]
        try:
            import altair as alt

            long_df = chart_df.reset_index().melt(
                id_vars="Ngày trong tuần",
                value_vars=["Món đã dùng", "Món bỏ hỏng"],
                var_name="Loại",
                value_name="Số món",
            )
            chart = (
                alt.Chart(long_df)
                .mark_bar()
                .encode(
                    x=alt.X("Ngày trong tuần:N", sort=week_order, title="Ngày trong tuần"),
                    y=alt.Y("Số món:Q", title="Số món"),
                    color=alt.Color(
                        "Loại:N",
                        scale=alt.Scale(
                            domain=["Món đã dùng", "Món bỏ hỏng"],
                            range=["#28745a", "#dc2626"],
                        ),
                        title="Loại",
                    ),
                    xOffset="Loại:N",
                    tooltip=["Ngày trong tuần", "Loại", "Số món"],
                )
                .properties(height=340)
            )
            st.altair_chart(chart, use_container_width=True)
        except Exception:
            st.bar_chart(chart_df, height=340)

        st.markdown("#### Nhật ký hoạt động gần đây")
        log_df = pd.DataFrame([
            {
                "Ngày": h["date"].strftime("%d/%m/%Y"),
                "Hoạt động / Tên món": h["meal_name"],
                "Đã dùng (món)": h["used_count"],
                "Bỏ hỏng (món)": h["wasted_count"],
            }
            for h in reversed(history)
        ])
        st.markdown(html_table(log_df), unsafe_allow_html=True)

st.divider()
st.caption("ChefGuard · Hệ thống quản lý thực phẩm & gợi ý nấu ăn an toàn.")