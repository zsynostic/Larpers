import re
import unicodedata
from datetime import date, timedelta
from typing import Dict, Any

def strip_accents(text: str) -> str:
    """Loại bỏ dấu tiếng Việt để so khớp regex không dấu"""
    text = unicodedata.normalize('NFD', text)
    text = ''.join(char for char in text if unicodedata.category(char) != 'Mn')
    return text.replace('đ', 'd').replace('Đ', 'D').lower().strip()

def has_keyword(text: str, keywords: list) -> bool:
    """So khớp theo ranh giới từ, tránh khớp nhầm substring (vd 'an gi' trong 'an gi cung duoc')"""
    return any(re.search(rf"\b{re.escape(kw)}\b", text) for kw in keywords)    

class ChefGuardNLRouter:
    def __init__(self):
        pass

    def parse_add_item(self, query: str) -> Dict[str, Any]:
        """Bóc tách cú pháp thêm món, giữ nguyên dấu tiếng Việt chuẩn"""
        query_no_accents = strip_accents(query)
        pattern = r"(?:them|them vao|mua)\s+(\d+(?:\.\d+)?)\s*([a-zA-Z\s]+?)\s+(?:han|hsd|date|con)\s+(\d+)\s*(?:ngay)?"
        match = re.search(pattern, query_no_accents)
        
        if match:
            qty = float(match.group(1))
            days = int(match.group(3))
            
            # Cắt trực tiếp trên chuỗi gốc query để không mất dấu tiếng Việt
            start_idx, end_idx = match.span(2)
            raw_item_original = query[start_idx:end_idx].strip()
            
            units = ["quả", "qua", "trái", "trai", "kg", "g", "gam", "hộp", "hop", "bó", "bo", "miếng", "mieng", "bịch", "bich", "lon", "cái", "cai", "củ", "cu"]
            words = raw_item_original.split()
            unit = "phần"
            item_name = raw_item_original
            
            if len(words) > 1 and strip_accents(words[0]) in [strip_accents(u) for u in units]:
                unit = words[0]
                item_name = " ".join(words[1:])
                
            return {
                "success": True,
                "name": item_name.strip().capitalize(),
                "quantity": qty,
                "unit": unit,
                "days_left": days,
                "expiry_date": date.today() + timedelta(days=days),
                "category": "Rau củ" if any(x in query_no_accents for x in ["ca chua", "rau", "cu"]) else "Khác",
                "compartment": "Ngăn mát",
                "opened": False
            }
        return {"success": False}

    def route_and_respond(self, query: str, inventory: list, members: list, recipes: list = None) -> Dict[str, Any]:
        raw_text = query.strip()
        q_no = strip_accents(raw_text)

        # KỊCH BẢN 1: THÊM THỰC PHẨM
        if re.match(r"(them|mua)\b", q_no) or "them vao" in q_no:
            parsed = self.parse_add_item(raw_text)
            if parsed["success"]:
                return {
                    "type": "ADD_ITEM",
                    "item": parsed,
                    "reply": f"Đã nhận diện: Thêm **{parsed['quantity']:g} {parsed['unit']} {parsed['name']}** (hạn {parsed['days_left']} ngày) vào tủ lạnh!"
                }
            return {
                "type": "TEXT",
                "reply": "ChefGuard chưa hiểu rõ số lượng hoặc hạn dùng. Bạn hãy gõ theo mẫu: *'thêm 2 quả cà chua hạn 5 ngày'* nhé!"
            }

        # KỊCH BẢN 2: HỎI TỒN KHO TRONG TỦ
        if has_keyword(q_no, ["trong tu con gi", "tu lanh con gi", "con gi trong tu", "co gi de an", "trong tu co gi"]):
            if not inventory:
                return {
                    "type": "TEXT",
                    "reply": "Tủ lạnh hiện đang trống! Bạn hãy nhập thực phẩm hoặc ra lệnh để thêm nhé."
                }
            today = date.today()
            items_list = []
            for it in inventory:
                days = (it["expiry_date"] - today).days if isinstance(it.get("expiry_date"), date) else it.get("days_left", 0)
                items_list.append(f"- **{it['name']}**: {it.get('quantity', 1):g} {it.get('unit', '')} (còn {days} ngày)")
            return {
                "type": "TEXT",
                "reply": "📋 **Hiện tại trong tủ lạnh đang có:**\n" + "\n".join(items_list)
            }

        # KỊCH BẢN 3: GỢI Ý MÓN ĂN
        if has_keyword(q_no, ["doi qua", "an gi cung duoc", 
                       "nau gi cung duoc","gi cung duoc", "sao cung duoc", "met qua"]):
            return{
                "type": "TEXT",
                "reply": (
                    "ChefGuard thấy bạn đang đói nhưng chưa rõ ràng buộc! "
                    "Hãy cho mình biết thêm: **Bữa này nấu cho mấy người ăn** "
                    "và bạn muốn **ưu tiên nấu đồ sắp hết hạn trong tủ** hay muốn đi chợ mua thêm món mới?"
                )
            }

        # KỊCH BẢN 4: CÂU HỎI MƠ HỒ
        if has_keyword(q_no, ["nau gi", "an gi", "thuc don", "mon gi"]):
            return self._call_or_mock_engine(inventory, members, recipes)

        # KỊCH BẢN 5: NGOÀI PHẠM VI
        return {
            "type": "TEXT",
            "reply": (
                "Dạ ChefGuard là trợ lý chuyên quản lý tủ lạnh và lập kế hoạch bữa ăn gia đình. "
                "Hiện mình chưa hỗ trợ thông tin này. Bạn có thể hỏi: *'trong tủ còn gì'*, *'nấu gì hôm nay'*, "
                "hoặc ra lệnh *'thêm 2 quả cà chua hạn 5 ngày'* nhé!"
            )
        }

    def _call_or_mock_engine(self, inventory, members, recipes) -> Dict[str, Any]:
        try:
            from engine import plan_meals
            results = plan_meals(inventory, members, recipes, T=3)
            return {"type": "RECOMMENDATION", "data": results, "is_mock": False}
        except Exception:
            mock_results = {
                "status": "SUCCESS",
                "schedule": [
                    {
                        "order": 1,
                        "dish_name": "Cà chua trứng đậu phụ",
                        "cooking_time": "25 phút",
                        "rescued_ingredients": "Cà chua (còn 1 ngày), Đậu phụ (còn 2 ngày)",
                        "safety": "Allergy-free ✓ Diet-checked (Chay) ✓"
                    },
                    {
                        "order": 2,
                        "dish_name": "Canh cà chua bắp cải",
                        "cooking_time": "30 phút",
                        "rescued_ingredients": "Bắp cải (còn 2 ngày)",
                        "safety": "Allergy-free ✓"
                    },
                    {
                        "order": 3,
                        "dish_name": "Trứng chiên hành lá",
                        "cooking_time": "15 phút",
                        "rescued_ingredients": "Hành lá (còn 1 ngày), Trứng gà (còn 5 ngày)",
                        "safety": "Allergy-free ✓"
                    }
                ]
            }
            return {"type": "RECOMMENDATION", "data": mock_results, "is_mock": True}