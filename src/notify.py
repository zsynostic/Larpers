import streamlit as st
from datetime import date

def render_expiry_banners(inventory_list: list):
    """
    - Món <= 2 ngày: Banner vàng ưu tiên dùng trước (FEFO)
    - Món <= 0 ngày: Banner đỏ báo nguy cơ quá hạn
    """
    if not inventory_list:
        return

    expired_items = []
    near_expiry_items = []
    today = date.today()

    for item in inventory_list:
        exp = item.get("expiry_date")
        if isinstance(exp, date):
            days = (exp - today).days
        else:
            days = item.get("days_left", 999)

        name = item.get("name", "Thực phẩm")
        if days < 0:
            expired_items.append(f"**{name}** (quá hạn {-days} ngày)")
        elif days <= 2:
            near_expiry_items.append(f"**{name}** (còn {days} ngày)")

    # 1. Cảnh báo đỏ: Quá hạn
    if expired_items:
        st.error(
            f"🚨 **NGUY CƠ NGỘ ĐỘC THỰC PHẨM:** {', '.join(expired_items)} đã quá hạn! "
            f"Hệ thống tự động khóa không đưa vào công thức nấu ăn. Vui lòng loại bỏ!",
            icon="⛔"
        )

    # 2. Cảnh báo vàng: Còn <= 2 ngày
    if near_expiry_items:
        st.warning(
            f"⚠️ **CẢNH BÁO HẠN DÙNG (FEFO):** {', '.join(near_expiry_items)} — ưu tiên dùng trước!",
            icon="⏳"
        )


def check_and_toast_allergy(item_name: str, members_list: list = None):
    """
    Việc 1: Thêm món trùng dị ứng trong gia đình -> Toast đỏ + liệt kê tên thành viên.
    Issue #20: dùng so khớp theo nhóm dị nguyên của engine ("Trứng" chặn "Trứng gà")
    thay cho so khớp chuỗi con, để cảnh báo khớp với bộ lọc an toàn của tab Gợi ý.
    """
    if not members_list:
        return False

    try:
        from src.engine import matches_allergen
    except Exception:
        matches_allergen = None

    name_clean = str(item_name or "").strip().lower()
    affected = []

    for m in members_list:
        m_name = m.get("name", "Thành viên")
        allergies = list(m.get("allergies", [])) + list(m.get("allergens", []))
        for a in allergies:
            a_clean = str(a or "").strip().lower()
            if not a_clean or a_clean == "khác":
                continue
            if matches_allergen is not None:
                hit = matches_allergen(item_name, a)
            else:
                hit = a_clean in name_clean or name_clean in a_clean
            if hit:
                entry = f"{m_name} (dị ứng {a})"
                if entry not in affected:
                    affected.append(entry)

    if affected:
        st.toast(
            f"🚨 CẢNH BÁO DỊ ỨNG: '{item_name}' trùng dị ứng của: {', '.join(affected)}!",
            icon="🛑"
        )
        return True
    return False


def notify_action(action_type: str, item_name: str, members_list: list = None):
    """Việc 1: kiểm tra dị ứng sau thao tác.

    Issue #14: KHÔNG tự bắn toast xác nhận ở đây nữa. app_demo.py đã bắn toast
    xác nhận qua queue_toast(), nên bắn thêm ở đây sẽ ra 2 toast trùng nhau.
    Hàm này chỉ còn nhiệm vụ cảnh báo dị ứng khi thêm món.
    """
    if action_type == "add":
        check_and_toast_allergy(item_name, members_list)
