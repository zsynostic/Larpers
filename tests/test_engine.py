import json
import time
from pathlib import Path
from src.engine import (
    DEFAULT_DATA_DIR,
    effective_expiry,
    urgency,
    filter_allergens,
    score,
    plan_meals,
    normalize_name,
    load_json_data,
)


def test_01_normalize_name_ca_khong_nham_ca_chua():
    assert normalize_name("Cá") == "ca"
    assert normalize_name("Cà chua") == "ca chua"
    assert normalize_name("Cá") != normalize_name("Cà chua")
    assert normalize_name("Đậu phụ") == "dau phu"


def test_02_filter_allergens_ca_khong_loai_nham_ca_chua():
    recipes = [
        {"name": "Canh cà chua trứng", "req": ["Cà chua", "Trứng gà"], "is_vegetarian": True},
        {"name": "Cá thu sốt cà chua", "req": ["Cá thu", "Cà chua"], "is_vegetarian": False},
        {"name": "Cá kho tộ", "req": ["Cá"], "is_vegetarian": False},
    ]
    members = [{"name": "An", "allergens": ["Cá"], "diet": []}]
    feasible = filter_allergens(recipes, members)
    names = [r["name"] for r in feasible]
    assert "Canh cà chua trứng" in names
    assert "Cá thu sốt cà chua" in names
    assert "Cá kho tộ" not in names


def test_03_effective_expiry_dung_ngan_vs_sai_ngan():
    item_ok = {"name": "Thịt heo", "category": "thit", "d_exp": 4.0, "opened": True, "correct_compartment": True, "near_ethylene": False}
    item_wrong = {"name": "Thịt heo", "category": "thit", "d_exp": 4.0, "opened": True, "correct_compartment": False, "near_ethylene": False}
    assert effective_expiry(item_ok) == 2.0
    assert effective_expiry(item_wrong) == 0.4


def test_04_effective_expiry_ethylene_rau_canh_chuoi_tao():
    rau_near = {"name": "Rau cải xanh", "category": "rau", "d_exp": 3.0, "opened": True, "correct_compartment": True, "near_ethylene": True}
    assert effective_expiry(rau_near) == 1.5


def test_05_urgency_hyperbolic_values():
    assert urgency(0.0) == 10.0
    assert abs(urgency(7.0) - (1.0 / 7.1)) < 1e-6
    assert urgency(-1.0) == 10.0


def test_06_safe_refusal_dict_schema_slide_output_3():
    recipes = [
        {"name": "Tôm rim thịt", "req": ["Tôm", "Thịt ba chỉ"], "is_vegetarian": False},
    ]
    members = [{"name": "Bình", "allergens": ["Tôm"], "diet": []}]
    res = filter_allergens(recipes, members)
    assert isinstance(res, dict)
    assert set(res.keys()) == {"status", "reason", "suggestion"}
    assert res["status"] == "SAFE_REFUSAL"
    assert len(res["reason"]) > 0
    assert len(res["suggestion"]) > 0


def test_07_plan_meals_safe_refusal_propagation():
    inventory, _, recipes = load_json_data()
    members = [{"name": "Khách", "allergens": ["Cà chua", "Trứng gà", "Đậu phụ"], "diet": ["chay"]}]
    res = plan_meals(inventory, members, recipes, T=3)
    assert isinstance(res, dict)
    assert set(res.keys()) == {"status", "reason", "suggestion"}
    assert res["status"] == "SAFE_REFUSAL"


def test_08_score_health_factor_gout_va_tieu_duong():
    recipe_gout = {"name": "Thịt kho trứng", "req": ["Thịt ba chỉ", "Trứng gà"], "risk_tags": ["gout"]}
    recipe_dm = {"name": "Cơm chiên trứng", "req": ["Cơm nguội", "Trứng gà"], "risk_tags": ["tieu_duong"]}
    weights = {"thit ba chi": 1.0, "trung ga": 1.0, "com nguoi": 1.0}
    s_gout, _, _ = score(recipe_gout, weights, [{"health_risks": ["gout"]}])
    s_dm, _, _ = score(recipe_dm, weights, [{"health_risks": ["tieu_duong"]}])
    assert abs(s_gout - 2.0 * 0.3) < 1e-6
    assert abs(s_dm - 2.0 * 0.4) < 1e-6


def test_09_score_shopping_penalty_missing_items():
    recipe = {"name": "Món thiếu", "req": ["Cà chua", "Nấm hương"], "risk_tags": []}
    weights = {"ca chua": 1.0}
    s, avail, miss = score(recipe, weights, [])
    assert avail == ["Cà chua"]
    assert miss == ["Nấm hương"]
    assert abs(s - (1.0 - 2.0 * 1)) < 1e-6


def test_10_recipes_json_it_nhat_12_mon_viet_nam_co_dau():
    with open(DEFAULT_DATA_DIR / "recipes.json", encoding="utf-8") as f:
        recipes = json.load(f)
    assert len(recipes) >= 12
    for r in recipes:
        assert "name" in r and len(r["name"]) > 0
        assert "req" in r and len(r["req"]) > 0
        assert "opt" in r
        assert "steps" in r and len(r["steps"]) > 0


def test_11_demo_slide_8_ca_chua_trung_dau_phu():
    inventory, members, recipes = load_json_data()
    result = plan_meals(inventory, members, recipes, T=3)
    assert result["status"] == "OK"
    assert len(result["schedule"]) == 3
    assert result["schedule"][0]["dish_name"] == "Cà chua trứng đậu phụ"

def test_12_loc_gia_vi_tuy_chon_opt_an_toan():
    inventory = [
        {"name": "Cà chua", "category": "rau", "qty": 4, "d_exp": 2.0},
        {"name": "Trứng gà", "category": "trung", "qty": 4, "d_exp": 3.0},
    ]
    recipes = [
        {
            "name": "Canh cà chua trứng",
            "req": ["Cà chua", "Trứng gà"],
            "opt": [
                {"name": "Hành lá", "amount": 2, "unit": "nhánh"},
                {"name": "Nước mắm", "amount": 1, "unit": "muỗng canh"},
                {"name": "Đậu phộng", "amount": 10, "unit": "g"},
            ],
            "is_vegetarian": True,
        }
    ]
    members = [{"name": "An", "allergens": ["Đậu phộng"], "diet": ["chay"]}]
    res = plan_meals(inventory, members, recipes, T=1)
    opt_list = res["schedule"][0]["optional_ingredients"]
    assert "Hành lá" in opt_list
    assert "Nước mắm" not in opt_list
    assert "Đậu phộng" not in opt_list


def test_13_nut_that_co_chai_d_exp_nho_hon_t_opened():
    milk_near_exp = {
        "name": "Sữa tươi",
        "category": "sua",
        "d_exp": 1.0,
        "opened": True,
        "correct_compartment": True,
        "near_ethylene": False,
    }
    assert effective_expiry(milk_near_exp) == 1.0


def test_14_cap_nhat_kho_va_tang_trong_so_qua_cac_bua_an():
    inventory = [
        {"name": "Cà chua", "category": "rau", "qty": 2, "d_exp": 2.0},
        {"name": "Trứng gà", "category": "trung", "qty": 2, "d_exp": 2.0},
        {"name": "Đậu phụ", "category": "rau", "qty": 2, "d_exp": 2.0},
    ]
    recipes = [
        {
            "name": "Canh cà chua trứng",
            "req": [{"name": "Cà chua", "amount": 2}, {"name": "Trứng gà", "amount": 2}],
            "is_vegetarian": True,
        },
        {
            "name": "Đậu phụ chiên",
            "req": [{"name": "Đậu phụ", "amount": 1}],
            "is_vegetarian": True,
        },
    ]
    res = plan_meals(inventory, [], recipes, T=2)
    assert inventory[0]["qty"] == 2  # Không làm thay đổi dữ liệu đầu vào gốc
    w_meal_1 = res["step_logs"][0]["weights_snapshot"]["dau phu"]
    w_meal_2 = res["step_logs"][1]["weights_snapshot"]["dau phu"]
    assert w_meal_2 > w_meal_1


def test_15_nhan_tich_health_factor_nhieu_benh_nen():
    recipe = {
        "name": "Món nhiều rủi ro",
        "req": ["Thịt ba chỉ", "Cơm nguội"],
        "risk_tags": ["gout", "tieu_duong"],
    }
    weights = {"thit ba chi": 1.0, "com nguoi": 1.0}
    members = [
        {"name": "Ông", "health_risks": ["gout"]},
        {"name": "Bà", "health_risks": ["tieu_duong"]},
    ]
    s, _, _ = score(recipe, weights, members)
    assert abs(s - (2.0 * 0.3 * 0.4)) < 1e-6


def test_16_tie_break_bang_diem_uu_tien_it_mua_sam_hon():
    # Món A: 1 đồ có sẵn (d_exp=0.4 -> w=2.0), thiếu 0 -> score = 2.0
    # Món B: 1 đồ có sẵn (d_exp=0.15 -> w=4.0), thiếu 1 (-2.0) -> score = 2.0
    inventory = [
        {"name": "Cà chua", "category": "rau", "qty": 2, "d_exp": 0.4},
        {"name": "Hành lá", "category": "rau", "qty": 2, "d_exp": 0.15},
    ]
    recipes = [
        {"name": "Món B thiếu đồ", "req": ["Hành lá", "Nấm hương"], "is_vegetarian": True},
        {"name": "Món A đủ đồ", "req": ["Cà chua"], "is_vegetarian": True},
    ]
    res = plan_meals(inventory, [], recipes, T=1)
    assert res["schedule"][0]["dish_name"] == "Món A đủ đồ"


def test_17_canh_bao_het_han_do_con_ton_slide_11():
    inventory = [
        {"name": "Cà chua", "category": "rau", "qty": 2, "d_exp": 2.0},
        {"name": "Trứng gà", "category": "trung", "qty": 2, "d_exp": 3.0},
        {"name": "Rau cải xanh", "category": "rau", "qty": 200, "unit": "g", "d_exp": 1.0},
    ]
    recipes = [
        {
            "name": "Canh cà chua trứng",
            "req": [{"name": "Cà chua", "amount": 2}, {"name": "Trứng gà", "amount": 2}],
            "is_vegetarian": True,
        },
    ]
    res = plan_meals(inventory, [], recipes, T=1)
    assert len(res["expiry_alerts"]) == 1
    assert "Rau cải xanh" in res["expiry_alerts"][0]


def test_18_hieu_nang_duoi_15ms_va_tinh_xac_dinh_slide_24():
    inventory, members, recipes = load_json_data()
    t0 = time.perf_counter()
    res1 = plan_meals(inventory, members, recipes, T=6)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    res2 = plan_meals(inventory, members, recipes, T=6)

    assert res1 == res2
    assert elapsed_ms < 15.0