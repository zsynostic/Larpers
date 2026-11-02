"""
router.py - (Requirement R5)
Group: 8
Project: ChefGuard - CSC10014
"""

import os
from typing import Dict, Any, Optional

class ChefGuardRouter:
    def __init__(self):
        # 1. Từ khóa nhận diện ý định hỏi món ăn
        self.meal_intent_keywords = [
            "nấu", "ăn gì", "món gì", "gợi ý", "thực đơn", 
            "bữa tối", "bữa trưa", "bữa sáng", "hôm nay ăn", 
            "chỉ cách nấu", "chế biến"
        ]
        
        # 2. Từ khóa nhận diện câu nói mơ hồ (Cần kích hoạt Clarification Path theo chuẩn R5)
        self.vague_keywords = [
            "đói", "đói quá", "ăn gì cũng được", "gì cũng được", 
            "tùy", "sao cũng được", "mệt quá"
        ]

    def route(self, user_text: str = "", image_path: Optional[str] = None) -> Dict[str, Any]:
        """Phân loại yêu cầu đầu vào để chuyển đến module xử lý phù hợp."""
        # Nhánh 1: Nếu có ảnh hóa đơn -> Chuyển sang module Vision AI bóc tách
        if image_path:
            return {
                "route": "ROUTE_OCR",
                "action": "FORWARD_TO_VISION_AI",
                "message": "Đã nhận diện ảnh hóa đơn. Đang chuyển tiếp cho module Vision AI bóc tách...",
                "payload": {"image_path": image_path}
            }

        text_clean = user_text.lower().strip()

        if not text_clean:
            return {
                "route": "ROUTE_FALLBACK",
                "action": "EMPTY_INPUT",
                "message": "Vui lòng nhập câu hỏi hoặc tải lên ảnh hóa đơn!",
                "payload": None
            }

        # Nhánh 2: Câu hỏi mơ hồ -> Hỏi lại người dùng để lấy thêm dữ kiện (Chuẩn R5)
        is_vague = any(vague in text_clean for vague in self.vague_keywords)
        if is_vague and len(text_clean.split()) <= 4:
            return {
                "route": "ROUTE_CLARIFICATION",
                "action": "ASK_FOR_CONSTRAINTS",
                "message": (
                    "ChefGuard thấy bạn đang đói nhưng chưa rõ ràng buộc! "
                    "Hãy cho mình biết thêm: Bữa này nấu cho mấy người ăn "
                    "và bạn muốn ưu tiên dùng đồ trong tủ hay đi chợ mua thêm?"
                ),
                "payload": {"original_query": user_text}
            }

        # Nhánh 3: Hỏi món ăn -> Gọi thuật toán tính toán Solution 3
        is_meal_request = any(kw in text_clean for kw in self.meal_intent_keywords)
        if is_meal_request:
            return {
                "route": "ROUTE_RECOMMEND",
                "action": "FORWARD_TO_SCORING_ENGINE",
                "message": "Đang tính toán các ràng buộc và xếp hạng món ăn phù hợp...",
                "payload": {"raw_query": user_text}
            }

        # Nhánh 4: Ngoài phạm vi -> Fallback
        return {
            "route": "ROUTE_FALLBACK",
            "action": "OUT_OF_SCOPE",
            "message": "Xin lỗi, ChefGuard chỉ hỗ trợ: (1) Quét hóa đơn nạp tủ, và (2) Gợi ý món ăn tối ưu.",
            "payload": None
        }