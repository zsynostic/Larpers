import os
import sys
import unicodedata
from datetime import date, timedelta
from html import escape
import pandas as pd
import streamlit as st
import streamlit.components.v1 as components

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

# =====================================================================
# ĐIỂM 1: IMPORT CÓ CỜ KIỂM TRA (IMPORT TỪNG HÀM ĐỘC LẬP)
# =====================================================================
_IMPORT_ERRORS = []

def normalize_name(text: str) -> str:
    text = str(text).strip().lower().replace("đ", "d")
    return "".join(
        c for c in unicodedata.normalize("NFD", text)
        if unicodedata.category(c) != "Mn"
    )

def effective_expiry(item: dict, t_curr: float = 0.0) -> float:
    d_rem = float(item.get("d_exp", 3.0)) - t_curr
    usda = {"sua": 7.0, "thit": 2.0, "rau": 3.0, "trung": 5.0}
    cat = normalize_name(item.get("category", "rau"))
    t_open = usda.get(cat, 3.0) if item.get("opened") else d_rem
    k_temp = 1.0 if item.get("correct_compartment", True) else 0.2
    k_eth = 0.5 if item.get("near_ethylene", False) else 1.0
    return min(d_rem, t_open * k_temp * k_eth)

def urgency(days: float) -> float:
    return round(1.0 / (max(0.0, float(days)) + 0.1), 2)

def load_json_data():
    return [], [], []

def plan_meals(items, members, recipes, T=3):
    if not items:
        return {
            "status": "SAFE_REFUSAL",
            "reason": "Tủ lạnh hiện đang trống.",
            "suggestion": "Hãy thêm nguyên liệu vào tủ lạnh trước khi gợi ý.",
        }
    return {"status": "OK", "schedule": [], "expiry_alerts": []}

try:
    import src.engine as _eng
    ENGINE_OK = True
    for _fn_name in ("effective_expiry", "urgency", "plan_meals", "load_json_data", "normalize_name"):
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

    def render_expiry_banners(inventory):
        pass

    def notify_action(action_type, target_name="", members=None):
        pass

try:
    from src.router import ChefGuardRouter
    ROUTER_OK = True
except Exception as e:
    ROUTER_OK = False
    _IMPORT_ERRORS.append(f"src.router ({e})")
    ChefGuardRouter = None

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

st.set_page_config(page_title="Tủ Lạnh Thông Minh", page_icon="🥬", layout="wide")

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
    "bơ": "🧈", "trứng": "🥚", "gạo": "🍚", "mì": "🍜", "bánh mì": "🍞",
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

    // Nếu form nằm trong sidebar (khung chat NL) thì để Enter gửi lệnh bình thường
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
    """Việc 3: Render dict {status, reason, suggestion} thành thẻ cảnh báo đẹp, không dump JSON thô."""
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
# CHUẨN HÓA DỮ LIỆU ĐỒNG NHẤT GIỮA UI <-> ENGINE <-> ROUTER <-> NOTIFY
# =====================================================================
def normalize_router_item(raw_item: dict) -> dict:
    """Đảm bảo item từ router ADD_ITEM luôn có đủ expiry_date (date), category, quantity, unit."""
    today = date.today()
    exp_val = raw_item.get("expiry_date")
    if isinstance(exp_val, str):
        try:
            exp_date = date.fromisoformat(exp_val)
        except ValueError:
            exp_date = today + timedelta(days=int(float(raw_item.get("d_exp", 5))))
    elif isinstance(exp_val, date):
        exp_date = exp_val
    else:
        exp_date = today + timedelta(days=int(float(raw_item.get("d_exp", 5))))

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
    """Chuyển item từ UI sang dict cho src/engine.py (và giữ cả expiry_date cho notify.py)."""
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
    """Tạo danh sách thành viên chứa đồng thời cả 'allergies' lẫn 'allergens', 'diet', 'health_risks'."""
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
    """Quy đổi đơn vị cơ bản (kg<->gram, lít<->ml) khi trừ tồn kho."""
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
# CỔNG KẾT NỐI ENGINE GỢI Ý MÓN ĂN
# =====================================================================
def generate_meal_recommendation(inventory: list, allergies: set, meal_goal: str, T: int = 3) -> dict:
    _, _, recipes_db = load_json_data()

    filtered_recipes = list(recipes_db)
    if "nhanh gọn" in meal_goal.lower():
        fast = [r for r in filtered_recipes if int(r.get("prep_time", 30)) <= 20]
        if fast:
            filtered_recipes = fast
    elif "thanh đạm" in meal_goal.lower():
        light = [
            r for r in filtered_recipes
            if not any(tag in [normalize_name(t) for t in r.get("tags", [])] for tag in ("gout", "high_purine", "chien", "ran"))
        ]
        if light:
            filtered_recipes = light

    eng_items = [to_engine_item(x) for x in inventory]
    eng_members = build_universal_members()

    res = plan_meals(eng_items, eng_members, filtered_recipes, T=T)

    if res.get("status") == "SAFE_REFUSAL":
        return res

    ui_recipes = []
    for meal in res.get("schedule", []):
        matched = next((r for r in recipes_db if r.get("name") == meal.get("dish_name")), {})

        ings = []
        for req in matched.get("req", []):
            if isinstance(req, dict):
                ings.append({
                    "name": str(req.get("name", "")),
                    "use_qty": float(req.get("amount", 1.0)),
                    "unit": str(req.get("unit", "phần")),
                })
            elif isinstance(req, str):
                ings.append({"name": req, "use_qty": 1.0, "unit": "phần"})

        rescued_list = meal.get("rescued_ingredients", [])
        rescued_str = ", ".join(rescued_list) if isinstance(rescued_list, list) and rescued_list else "Không có sẵn"
        missing_list = meal.get("missing_ingredients", [])
        missing_str = ", ".join(missing_list) if isinstance(missing_list, list) and missing_list else "Đủ nguyên liệu"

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
            "prep_time": f"{meal.get('prep_time_min', matched.get('prep_time', 20))} phút",
            "priority_note": f"Điểm Engine: {meal.get('score', 0)} · Giải cứu: {rescued_str}",
            "ingredients": ings,
            "steps": steps_text,
            "raw_steps_list": steps_list,
            "blocked_note": f"Gia vị an toàn: {opt_str}",
        })

    return {
        "status": "OK",
        "recipes": ui_recipes,
        "expiry_alerts": res.get("expiry_alerts", []),
    }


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
# KHỞI TẠO SESSION STATE & HÀNG ĐỢI TOAST (ĐIỂM 2 & 4)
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
    today = date.today()
    st.session_state.inventory = [
        {
            "name": "Sữa tươi", "quantity": 2.0, "unit": "hộp",
            "expiry_date": today + timedelta(days=2), "category": "Sữa & chế phẩm",
            "opened": True, "correct_compartment": False, "near_ethylene": False,
        },
        {
            "name": "Thịt gà", "quantity": 500.0, "unit": "gram",
            "expiry_date": today + timedelta(days=3), "category": "Thịt",
            "opened": False, "correct_compartment": True, "near_ethylene": False,
        },
        {
            "name": "Cà rốt", "quantity": 5.0, "unit": "củ",
            "expiry_date": today + timedelta(days=6), "category": "Rau củ",
            "opened": False, "correct_compartment": True, "near_ethylene": True,
        },
    ]

if "meal_history" not in st.session_state:
    st.session_state.meal_history = []

if "last_recommendation" not in st.session_state:
    st.session_state.last_recommendation = None

if "cooking_detail" not in st.session_state:
    st.session_state.cooking_detail = None

if "cook_session_id" not in st.session_state:
    # Điểm 4: Bộ đếm số lần nấu để làm mới key của checkbox hướng dẫn nấu
    st.session_state.cook_session_id = 0

if "chat_history" not in st.session_state:
    st.session_state.chat_history = []

if "pending_toasts" not in st.session_state:
    # Điểm 2: Lưu thông báo trước khi st.rerun() và hiển thị ở đầu lần chạy kế tiếp
    st.session_state.pending_toasts = []


def queue_toast(msg: str, icon: str = "✅", action_type: str | None = None, target_name: str = "", members=None):
    """Điểm 2: Đưa thông báo vào session_state để không bị mất khi gọi st.rerun()."""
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


def expiry_status(item):
    days = effective_expiry(to_engine_item(item), t_curr=0.0)
    w = urgency(days)
    if days <= 1.0:
        status = "🔴 Khẩn cấp"
    elif days <= 3.0:
        status = "🟡 Cần ăn sớm"
    else:
        status = "🟢 An toàn"
    return days, w, status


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
        name = normalize_name(item["name"])
        for a in sorted(allergies):
            a_norm = normalize_name(a)
            hit = a_norm in name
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
    <h1>🥬 Tủ Lạnh Thông Minh</h1>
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

# Banner cảnh báo hết hạn (từ src/notify.py)
render_expiry_banners(st.session_state.inventory)

# Điểm 1: Cảnh báo rõ trên Sidebar nếu đang chạy bằng engine/module dự phòng
if not ENGINE_OK:
    st.sidebar.warning("⚠️ Đang dùng engine dự phòng (`src/engine.py` chưa nối được).")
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

    if ChefGuardRouter is not None:
        router = ChefGuardRouter()
        routed = router.route(user_text=user_q)
        route_type = routed.get("route")
        route_msg = routed.get("message", "")

        if route_type == "ROUTE_RECOMMEND":
            rec_data = generate_meal_recommendation(
                inventory=st.session_state.inventory,
                allergies=all_allergies(),
                meal_goal="Ưu tiên giải cứu đồ sắp hết hạn",
                T=3,
            )
            st.session_state.last_recommendation = rec_data
            if rec_data.get("status") == "SAFE_REFUSAL":
                msg_txt = (
                    f"{route_msg}\n\n"
                    f"🛡️ **CHẶN AN TOÀN:** {rec_data.get('reason', '')}\n"
                    f"💡 {rec_data.get('suggestion', '')}"
                )
            else:
                recipes = rec_data.get("recipes", [])
                if not recipes:
                    msg_txt = f"{route_msg}\n\nChưa tìm thấy món phù hợp với nguyên liệu hiện có."
                else:
                    lines = [f"{route_msg}\n\n🎯 **GỢI Ý THỰC ĐƠN:**"]
                    for r in recipes:
                        lines.append(f"• 🍲 **{r['title']}** ({r['prep_time']}) — {r['priority_note']}")
                    msg_txt = "\n".join(lines)
            st.session_state.chat_history.append({"role": "assistant", "text": msg_txt})

        elif route_type == "ROUTE_CLARIFICATION":
            st.session_state.chat_history.append({
                "role": "assistant",
                "text": f"🤔 **Cần làm rõ (R5):** {route_msg}"
            })

        else:
            st.session_state.chat_history.append({
                "role": "assistant",
                "text": route_msg or "Đã xử lý yêu cầu."
            })
    else:
        st.session_state.chat_history.append({
            "role": "assistant",
            "text": "Module router chưa được tải. Hãy dùng các tab chính để thao tác."
        })
    st.rerun()

st.sidebar.markdown("---")
for msg in reversed(st.session_state.chat_history[-3:]):
    if msg["role"] == "user":
        st.sidebar.info(f"🧑 {msg['text']}")
    else:
        st.sidebar.success(f"🤖 {msg['text']}")

profile_tab, fridge_tab, cook_tab, stats_tab = st.tabs([
    "👤 Hồ sơ người dùng",
    "🥗 Tủ lạnh thông minh",
    "🍳 Gợi ý nấu ăn",
    "📊 Thống kê"
])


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
                queue_toast(f"Đã lưu hồ sơ của {name.strip()}!", "✅", "update", f"hồ sơ của {name.strip()}")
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
                    queue_toast(f"Đã thêm thành viên {m_name.strip()}!", "👨‍👩‍👧‍👦", "update", f"thành viên {m_name.strip()}")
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
                    removed_m = profile["members"].pop(labels.index(chosen_member))
                    queue_toast(f"Đã xóa thành viên {removed_m['name']}.", "🗑️")
                    st.rerun()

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
    st.subheader("Tủ lạnh thông minh")
    st.caption("Quản lý thực phẩm và tính hạn sử dụng thực tế (effective_expiry) theo điều kiện bảo quản.")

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
                c_op, c_cp, c_et = st.columns(3)
                opened = c_op.checkbox("Đã mở nắp / cắt", value=False)
                correct_compartment = c_cp.checkbox("Để đúng ngăn", value=True)
                near_ethylene = c_et.checkbox("Để cạnh chuối/táo", value=False)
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
            elif days == 0:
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
                queue_toast(f"Đã xóa {removed['name']} khỏi tủ.", "🗑️", "delete", removed["name"])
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
# TAB 3: GỢI Ý NẤU ĂN (ĐÃ XỬ LÝ ĐIỂM 3 & 4)
# =====================================================================
with cook_tab:
    st.subheader("Gợi ý nấu ăn thông minh")
    st.caption("Hệ thống ưu tiên giải cứu thực phẩm sắp hết hạn và tự động loại trừ các thành phần gây dị ứng.")

    cooking = st.session_state.cooking_detail
    if cooking is not None:
        data = cooking["data"]
        cook_id = cooking.get("session_id", 0)
        used_n = cooking.get("used_count", 0)
        if used_n > 0:
            st.success(f"🎉 Đã ghi nhận bữa nấu! Đã trừ {used_n} nguyên liệu khỏi tủ và cập nhật sang tab Thống kê.")
        else:
            st.info("ℹ️ Món ăn này không dùng nguyên liệu nào đang có sẵn trong tủ lạnh (0 món được trừ).")
        st.subheader(f"👩‍🍳 {cooking['title']}")
        if data.get("status") != "OK":
            st.error(data.get("reason", "Không lấy được hướng dẫn nấu cho món này."))
        else:
            st.caption(f"⏱️ Tổng thời gian: {data.get('total_time', '—')} · 👥 Khẩu phần: {data.get('servings', '—')}")
            st.markdown("**🧺 Nguyên liệu**")
            for x in data.get("ingredients", []):
                st.markdown(f"- {x['name']}: {x['use_qty']:g} {x['unit']}")
            st.markdown("**📋 Các bước thực hiện**")
            for i, step in enumerate(data.get("steps", []), start=1):
                timer = f" · ⏲️ {step['timer_min']} phút" if step.get("timer_min") else ""
                # Điểm 4: Gắn cook_id vào key để nấu lại cùng món không bị dính tick cũ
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
            result = generate_meal_recommendation(
                inventory=st.session_state.inventory,
                allergies=all_allergies(),
                meal_goal=meal_goal,
                T=int(num_meals_T),
            )
            st.session_state.last_recommendation = result

        rec = st.session_state.last_recommendation
        if rec is None:
            render_empty_state(
                "🍳",
                "Sẵn sàng gợi ý thực đơn từ tủ lạnh của bạn",
                "Nhấn nút 'Tạo gợi ý món ăn' màu xanh phía trên để hệ thống phân tích nguyên liệu và kiểm tra an toàn dị ứng."
            )
        elif rec.get("status") == "SAFE_REFUSAL":
            render_safe_refusal(rec)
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
                for idx, r in enumerate(recipes):
                    ing_text = ", ".join(f"{x['name']} ({x['use_qty']:g} {x['unit']})" for x in r["ingredients"]) or "Theo công thức chuẩn"
                    steps_str = " → ".join(map(str, r["steps"])) if isinstance(r["steps"], list) else str(r["steps"])
                    st.markdown(f"""
                    <div class="recipe-card">
                      <h4>🍽️ {escape(str(r['title']))}</h4>
                      <div class="recipe-meta">⏱️ Thời gian: <strong>{escape(str(r['prep_time']))}</strong> · 🎯 {escape(str(r['priority_note']))}</div>
                      <p style="margin:0.35rem 0;"><strong>Nguyên liệu sử dụng:</strong> {escape(ing_text)}</p>
                      <p style="margin:0.35rem 0;"><strong>Cách làm nhanh:</strong> {escape(steps_str)}</p>
                      <p style="margin:0.35rem 0 0; color:#166534; font-size:0.9rem;">🛡️ {escape(str(r['blocked_note']))}</p>
                    </div>
                    """, unsafe_allow_html=True)

                    if st.button(f"✅ Nấu món này ngay ({r['title']})", key=f"cook_btn_{idx}", type="primary"):
                        used_items_count = 0
                        for req_ing in r["ingredients"]:
                            req_norm = normalize_name(req_ing["name"])
                            if not req_norm:
                                continue
                            for inv_item in st.session_state.inventory:
                                inv_norm = normalize_name(inv_item["name"])
                                if (req_norm in inv_norm or inv_norm in req_norm) and inv_item["quantity"] > 0:
                                    deduct_inventory_quantity(inv_item, float(req_ing["use_qty"]), str(req_ing["unit"]))
                                    used_items_count += 1
                                    break
                        st.session_state.inventory = [x for x in st.session_state.inventory if x["quantity"] > 0]

                        # Điểm 3: Ghi nhận đúng số nguyên liệu thực tế đã trừ (không ép max(1, ...))
                        st.session_state.meal_history.append({
                            "date": date.today(),
                            "meal_name": r["title"],
                            "used_count": used_items_count,
                            "wasted_count": 0
                        })
                        # Điểm 4: Tăng bộ đếm phiên nấu
                        st.session_state.cook_session_id += 1
                        st.session_state.cooking_detail = {
                            "title": r["title"],
                            "session_id": st.session_state.cook_session_id,
                            "used_count": used_items_count,
                            "data": get_cooking_instructions(r),
                        }
                        st.session_state.last_recommendation = None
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
        today = date.today()
        monday = today - timedelta(days=today.weekday())
        week_dates = [monday + timedelta(days=i) for i in range(7)]

        chart_rows = []
        for idx_d, d in enumerate(week_dates):
            label = f"{DAYS_VN[idx_d]} ({d.strftime('%d/%m')})"
            used_day = sum(h["used_count"] for h in history if h["date"] == d)
            wasted_day = sum(h["wasted_count"] for h in history if h["date"] == d)
            chart_rows.append({
                "Ngày trong tuần": label,
                "Món đã dùng": used_day,
                "Món bỏ hỏng": wasted_day
            })

        chart_df = pd.DataFrame(chart_rows).set_index("Ngày trong tuần")
        st.bar_chart(chart_df, color=["#28745a", "#dc2626"], height=340)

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
st.caption("Tủ Lạnh Thông Minh · Phiên bản trình diễn hệ thống quản lý thực phẩm & gợi ý nấu ăn an toàn.")
