import copy
import json
import unicodedata
from pathlib import Path

USDA_OPENED_DAYS: dict[str, float] = {
    "sua": 7.0,
    "thit": 2.0,
    "rau": 3.0,
    "trung": 5.0,
}

HEALTH_FACTORS: dict[str, float] = {
    "gout": 0.3,
    "tieu_duong": 0.4,
}

SHOPPING_PENALTY: float = 2.0
MEAL_TIME_STEP: float = 0.5

NON_VEG_KEYWORDS: set[str] = {
    "thit", "thit heo", "thit ba chi", "thit bo", "thit ga",
    "ca", "ca thu", "ca loc", "ca hoi",
    "tom", "cua", "muc", "hai san", "nuoc mam",
}


def normalize_name(name: str) -> str:
    """
    Việc 4: Bỏ dấu tiếng Việt + lowercase + chuẩn hóa khoảng trắng.
    normalize_name("Cá") -> "ca" != normalize_name("Cà chua") -> "ca chua".
    """
    if not name:
        return ""
    text = name.replace("đ", "d").replace("Đ", "D")
    nfd = unicodedata.normalize("NFD", text)
    no_accent = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
    return " ".join(no_accent.lower().strip().split())


# Nhóm dị nguyên: khai báo "Trứng" phải chặn được mọi biến thể cùng nhóm
# ("Trứng gà", "Trứng vịt", lòng đỏ...). Khóa và giá trị đều đã bỏ dấu.
ALLERGEN_GROUPS: dict[str, set[str]] = {
    "trung": {
        "trung", "trung ga", "trung vit", "trung cut", "trung chim cut",
        "long do", "long trang", "long dao", "banh trung",
    },
    "sua": {
        "sua", "sua tuoi", "sua dac", "sua chua", "sua bot", "bot sua",
        "pho mai", "phomai", "yaourt", "kem", "kem tuoi",
    },
    "dau phong": {"dau phong", "lac", "dau phong rang", "bo dau phong", "keo lac"},
    "dau nanh": {
        "dau nanh", "dau hu", "dau phu", "tau hu", "dau khuon",
        "nuoc tuong", "dau tuong", "sua dau nanh", "xi dau",
    },
    "lua mi": {
        "lua mi", "bot mi", "banh mi", "mi y", "pasta", "mi goi",
        "mi trang", "banh quy", "banh bao",
    },
    "tom": {"tom", "tom su", "tom the", "tom hum", "tom kho", "tep", "tep kho"},
    "cua": {"cua", "cua dong", "cua bien", "cua rang me", "ghe"},
    "muc": {"muc", "muc ong", "muc kho", "bach tuoc"},
    "ca": {
        "ca", "ca thu", "ca loc", "ca hoi", "ca basa", "ca ngu", "ca tre",
        "ca chinh", "ca trich", "ca kho", "ca hop", "ca vien",
    },
}

# Nhóm cha: dị ứng "Hải sản" bao trùm toàn bộ nhóm con.
ALLERGEN_SUPERGROUPS: dict[str, tuple[str, ...]] = {
    "hai san": ("tom", "cua", "muc", "ca"),
}


def _accent_tokens(name: str) -> list[str]:
    """Token còn dấu (chỉ đổi 'đ' -> 'd') để phân biệt 'cá' với 'cà'."""
    text = unicodedata.normalize("NFC", str(name or "")).replace("đ", "d").replace("Đ", "D")
    return text.lower().strip().split()


def _contains_run(haystack: list[str], needle: list[str]) -> bool:
    """Cụm token 'needle' nằm trọn trong 'haystack' theo ranh giới từ."""
    n, h = len(needle), len(haystack)
    if n == 0 or n > h:
        return False
    return any(haystack[i:i + n] == needle for i in range(h - n + 1))


def name_matches(name_a: str, name_b: str) -> bool:
    """
    So khớp tên nguyên liệu theo cụm từ, có phân biệt dấu:
    "Trứng gà" khớp "Trứng", "Cá thu" khớp "Cá",
    nhưng "Cà chua" KHÔNG khớp "Cá" ('cà' khác 'cá').
    """
    ta, tb = _accent_tokens(name_a), _accent_tokens(name_b)
    if not ta or not tb:
        return False
    if ta == tb:
        return True
    if _contains_run(ta, tb) or _contains_run(tb, ta):
        return True
    return normalize_name(name_a) == normalize_name(name_b)


def _allergen_keys(allergen: str) -> set[str]:
    """Mở rộng một dị ứng thành mọi tên trong nhóm (kể cả nhóm cha 'Hải sản')."""
    base = normalize_name(allergen)
    keys: set[str] = {base} if base else set()
    keys |= ALLERGEN_GROUPS.get(base, set())
    for supergroup, members in ALLERGEN_SUPERGROUPS.items():
        if base == supergroup or base in members:
            keys.add(supergroup)
            for member in members:
                keys.add(member)
                keys |= ALLERGEN_GROUPS.get(member, set())
    return {k for k in keys if k}


def matches_allergen(item_name: str, allergen: str) -> bool:
    """
    True nếu nguyên liệu thuộc nhóm dị ứng đã khai báo.
    "Trứng" chặn "Trứng gà"; "Hải sản" chặn "Cá thu", "Tôm sú";
    "Cá" không chặn "Cà chua" (khác dấu).
    """
    if not item_name or not allergen:
        return False
    allergen_norm = normalize_name(allergen)
    if not allergen_norm or allergen_norm == "khac":
        return False

    item_norm = normalize_name(item_name)
    item_tokens = item_norm.split()

    for key in _allergen_keys(allergen):
        if item_norm == key:
            return True
        # Từ khóa dài (>= 3 ký tự) khớp theo cụm: "trung" trong "trung ga ta".
        # Từ khóa ngắn như "ca" bắt buộc khớp đúng để không nhầm "ca chua".
        if len(key) >= 3 and _contains_run(item_tokens, key.split()):
            return True

    return name_matches(item_name, allergen)


def _extract_req_items(recipe: dict) -> list[dict]:
    """Chuẩn hóa danh sách nguyên liệu bắt buộc Req(r) hỗ trợ cả list[dict] và list[str]."""
    raw_req = recipe.get("req", [])
    result = []
    for entry in raw_req:
        if isinstance(entry, dict):
            result.append({
                "name": entry["name"],
                "norm": normalize_name(entry["name"]),
                "amount": float(entry.get("amount", 1)),
                "unit": entry.get("unit", ""),
            })
        else:
            result.append({
                "name": str(entry),
                "norm": normalize_name(str(entry)),
                "amount": 1.0,
                "unit": "",
            })
    return result


def _is_recipe_vegetarian(recipe: dict) -> bool:
    """Kiểm tra món ăn có phù hợp chế độ ăn chay hay không."""
    if "is_vegetarian" in recipe:
        return bool(recipe["is_vegetarian"])
    for item in _extract_req_items(recipe):
        if item["norm"] in NON_VEG_KEYWORDS:
            return False
    return True


def effective_expiry(item: dict, t_curr: float = 0.0) -> float:
    """
    effective_expiry(i) = min(D_exp - t_curr, T_opened * k_temp * k_eth)
    """
    base_remaining = float(item["d_exp"]) - t_curr
    k_temp = 1.0 if item.get("correct_compartment", True) else 0.2
    k_eth = 0.5 if item.get("near_ethylene", False) else 1.0

    if item.get("opened", False):
        cat_norm = normalize_name(item.get("category", "rau"))
        t_opened = USDA_OPENED_DAYS.get(cat_norm, 3.0)
        opened_limit = t_opened * k_temp * k_eth
        return min(base_remaining, opened_limit)

    return base_remaining * k_temp * k_eth


def urgency(days: float) -> float:
    """
    urgency(days) = 1 / (days + 0.1)  (0 ngay -> 10.0; 7 ngay -> ~0.14)
    """
    safe_days = max(0.0, float(days))
    return 1.0 / (safe_days + 0.1)


def filter_allergens(recipes: list[dict], members: list[dict]) -> list[dict] | dict:
    """
    Lọc cứng các món trùng dị ứng hoặc vi phạm chế độ ăn (chay).
    Dị ứng so khớp theo nhóm (matches_allergen): "Trứng" chặn "Trứng gà",
    "Hải sản" chặn "Cá thu"/"Tôm sú", nhưng "Cá" không chặn "Cà chua".
    Nếu còn 0 món -> trả về đúng dict {status, reason, suggestion} như slide OUTPUT 3.
    """
    family_allergens: list[str] = []
    require_vegetarian = False

    for member in members:
        for allergen in member.get("allergens", []):
            norm_a = normalize_name(allergen)
            if norm_a and norm_a != "khac" and allergen not in family_allergens:
                family_allergens.append(allergen)
        for diet in member.get("diet", []) + member.get("dietary_restrictions", []):
            if normalize_name(diet) in {"chay", "an chay", "vegetarian"}:
                require_vegetarian = True

    feasible_recipes: list[dict] = []
    for recipe in recipes:
        req_items = _extract_req_items(recipe)
        if any(
            matches_allergen(item["name"], allergen)
            for item in req_items
            for allergen in family_allergens
        ):
            continue

        if require_vegetarian and not _is_recipe_vegetarian(recipe):
            continue

        feasible_recipes.append(recipe)

    if not feasible_recipes:
        raw_allergens = sorted({a for m in members for a in m.get("allergens", [])})
        constraints = []
        if raw_allergens:
            constraints.append(f"dị ứng: {', '.join(raw_allergens)}")
        if require_vegetarian:
            constraints.append("chế độ ăn: chay")
        detail = "; ".join(constraints) if constraints else "ràng buộc hiện tại"
        return {
            "status": "SAFE_REFUSAL",
            "reason": f"Không có công thức nào thỏa mãn ràng buộc an toàn ({detail}) với danh sách công thức hiện có.",
            "suggestion": "Điều chỉnh lại ràng buộc dị ứng/chế độ ăn hoặc bổ sung thêm công thức và nguyên liệu phù hợp.",
        }

    return feasible_recipes


def _match_available(
    req_name: str,
    available_weights: dict[str, float],
    available_names: dict[str, str] | None = None,
) -> str | None:
    """
    Tìm khóa tồn kho khớp nhất với nguyên liệu yêu cầu.
    Ưu tiên trùng khít, sau đó khớp theo cụm từ có dấu ("Trứng gà" <-> "Trứng").
    """
    norm = normalize_name(req_name)
    if norm in available_weights:
        return norm
    if not available_names:
        return None
    for key, display in available_names.items():
        if key in available_weights and name_matches(req_name, display):
            return key
    return None


def score(
    recipe: dict,
    available_weights: dict[str, float],
    members: list[dict],
    available_names: dict[str, str] | None = None,
) -> tuple[float, list[str], list[str]]:
    """
    score(r) = (tong w co san - 2.0 * so mon thieu) * HealthFactor
    """
    req_items = _extract_req_items(recipe)
    available_items: list[str] = []
    missing_items: list[str] = []
    sum_w_available = 0.0

    for item in req_items:
        key = _match_available(item["name"], available_weights, available_names)
        if key is not None:
            available_items.append(item["name"])
            sum_w_available += available_weights[key]
        else:
            missing_items.append(item["name"])

    health_factor = 1.0
    recipe_risks = {normalize_name(tag) for tag in recipe.get("risk_tags", [])}
    for member in members:
        for condition in member.get("health_risks", []):
            cond_norm = normalize_name(condition)
            if cond_norm in recipe_risks and cond_norm in HEALTH_FACTORS:
                health_factor *= HEALTH_FACTORS[cond_norm]

    raw_utility = sum_w_available - (SHOPPING_PENALTY * len(missing_items))
    final_score = raw_utility * health_factor
    return final_score, available_items, missing_items


def plan_meals(
    items: list[dict],
    members: list[dict],
    recipes: list[dict],
    T: int,
) -> dict:
    """
    Lập lịch T bữa: lọc an toàn -> tính trọng số -> chọn max -> trừ kho -> tăng 0.5d & tính lại.
    Mỗi bữa ưu tiên món chưa xuất hiện để thực đơn không trùng lặp.
    Tự động gỡ bỏ các gia vị/nguyên liệu tùy chọn Opt(r) vi phạm dị ứng hoặc chế độ ăn chay.
    """
    feasible = filter_allergens(recipes, members)
    if isinstance(feasible, dict) and feasible.get("status") == "SAFE_REFUSAL":
        return feasible

    # Tập hợp dị ứng và chế độ chay của gia đình để lọc phần tùy chọn Opt(r)
    family_allergens = [
        a
        for m in members
        for a in m.get("allergens", [])
        if normalize_name(a) and normalize_name(a) != "khac"
    ]
    require_veg = any(
        normalize_name(d) in {"chay", "an chay", "vegetarian"}
        for m in members
        for d in m.get("diet", []) + m.get("dietary_restrictions", [])
    )

    inventory = copy.deepcopy(items)
    schedule: list[dict] = []
    shopping_list: dict[str, dict] = {}
    step_logs: list[dict] = []
    used_dishes: set[str] = set()

    for step in range(T):
        t_curr = step * MEAL_TIME_STEP

        available_weights: dict[str, float] = {}
        available_names: dict[str, str] = {}
        item_eff_days: dict[str, float] = {}

        for item in inventory:
            if float(item.get("qty", 1)) > 0:
                eff = effective_expiry(item, t_curr=t_curr)
                w = urgency(eff)
                norm_key = normalize_name(item["name"])
                item_eff_days[norm_key] = round(eff, 2)
                available_names[norm_key] = item["name"]
                available_weights[norm_key] = max(available_weights.get(norm_key, 0.0), w)

        candidates = []
        for r in feasible:
            s, avail, miss = score(r, available_weights, members, available_names)
            candidates.append({
                "recipe": r,
                "score": s,
                "available": avail,
                "missing": miss,
            })

        # Chống trùng món: chỉ xét lại món đã dùng khi không còn lựa chọn khác
        fresh = [
            c for c in candidates
            if normalize_name(c["recipe"]["name"]) not in used_dishes
        ]
        pool = fresh or candidates
        if not pool:
            break

        best = max(pool, key=lambda x: (x["score"], -len(x["missing"])))
        chosen_recipe = best["recipe"]
        used_dishes.add(normalize_name(chosen_recipe["name"]))
        req_map = {it["norm"]: it for it in _extract_req_items(chosen_recipe)}

        rescued_details = []
        for ing_display in best["available"]:
            norm_key = _match_available(ing_display, available_weights, available_names)
            if norm_key is None:
                continue
            req_amount = req_map[normalize_name(ing_display)]["amount"]
            rescued_details.append(
                f"{ing_display} (còn {item_eff_days.get(norm_key, 0.0)}d, "
                f"w={available_weights.get(norm_key, 0.0):.2f})"
            )
            for item in inventory:
                if normalize_name(item["name"]) == norm_key and float(item.get("qty", 1)) > 0:
                    item["qty"] = max(0.0, float(item.get("qty", 1)) - req_amount)
                    break

        for ing_display in best["missing"]:
            norm_key = normalize_name(ing_display)
            req_info = req_map.get(norm_key, {"amount": 1, "unit": ""})
            if ing_display not in shopping_list:
                shopping_list[ing_display] = {
                    "amount": req_info["amount"],
                    "unit": req_info["unit"],
                }
            else:
                shopping_list[ing_display]["amount"] += req_info["amount"]

        # Lọc gia vị/nguyên liệu tùy chọn Opt(r) an toàn theo ràng buộc gia đình
        safe_opt: list[str] = []
        for opt_item in chosen_recipe.get("opt", []):
            opt_name = opt_item["name"] if isinstance(opt_item, dict) else str(opt_item)
            opt_norm = normalize_name(opt_name)
            if any(matches_allergen(opt_name, a) for a in family_allergens):
                continue
            if require_veg and opt_norm in NON_VEG_KEYWORDS:
                continue
            safe_opt.append(opt_name)

        schedule.append({
            "meal_index": step + 1,
            "time_offset_days": t_curr,
            "dish_name": chosen_recipe["name"],
            "prep_time_min": chosen_recipe.get("prep_time_min", 20),
            "score": round(best["score"], 3),
            "rescued_ingredients": rescued_details,
            "missing_ingredients": best["missing"],
            "optional_ingredients": safe_opt,
        })

        step_logs.append({
            "step": step + 1,
            "t_curr": t_curr,
            "weights_snapshot": {k: round(v, 3) for k, v in available_weights.items()},
            "chosen": chosen_recipe["name"],
            "score": round(best["score"], 3),
        })

    t_end = T * MEAL_TIME_STEP
    expiry_alerts = []
    for item in inventory:
        if float(item.get("qty", 1)) > 0:
            rem = effective_expiry(item, t_curr=t_end)
            if rem <= 1.0:
                expiry_alerts.append(
                    f"⚠️ {item['name']} (còn {item['qty']} {item.get('unit', 'phần')}) chỉ còn {rem:.1f} ngày sử dụng sau chu kỳ {T} bữa!"
                )

    return {
        "status": "OK",
        "schedule": schedule,
        "shopping_list": shopping_list,
        "expiry_alerts": expiry_alerts,
        "step_logs": step_logs,
    }

DEFAULT_DATA_DIR = Path(__file__).resolve().parent.parent / "data"

def load_json_data(base_dir: str | Path = DEFAULT_DATA_DIR) -> tuple[list[dict], list[dict], list[dict]]:
    base = Path(base_dir)
    with open(base / "inventory.json", encoding="utf-8") as f:
        inventory = json.load(f)
    with open(base / "members.json", encoding="utf-8") as f:
        members = json.load(f)
    with open(base / "recipes.json", encoding="utf-8") as f:
        recipes = json.load(f)
    return inventory, members, recipes