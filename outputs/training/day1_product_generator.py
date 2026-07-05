import json
import random
from datetime import date, timedelta


# 这是“参数池”：脚本会从这里随机选择分类、商品名、品牌、供应商和保质期。
# 真实项目里，你可以把这里换成 Excel、CSV、JSON 或数据库里的基础资料。
PRODUCT_TEMPLATES = [
    {
        "category": "乳制品",
        "names": ["纯牛奶 250ml", "酸奶 180g", "高钙奶 1L"],
        "brands": ["牧源", "晨光", "优乳"],
        "supplier": "A 合作商",
        "shelf_life_days": 180,
    },
    {
        "category": "饮料",
        "names": ["可乐 500ml", "橙汁 450ml", "矿泉水 550ml"],
        "brands": ["乐汽", "清泉", "冰峰"],
        "supplier": "A 合作商",
        "shelf_life_days": 365,
    },
    {
        "category": "生鲜",
        "names": ["鸡蛋 10枚", "西红柿 500g", "黄瓜 500g"],
        "brands": ["农鲜", "绿园", "山禾"],
        "supplier": "B 合作商",
        "shelf_life_days": 14,
    },
    {
        "category": "日用品",
        "names": ["抽纸 3包", "牙膏 120g", "洗衣液 2kg"],
        "brands": ["家洁", "净白", "舒用"],
        "supplier": "C 合作商",
        "shelf_life_days": 1095,
    },
    {
        "category": "食品",
        "names": ["方便面 5连包", "薯片 90g", "饼干 120g"],
        "brands": ["好味", "麦田", "脆乐"],
        "supplier": "C 合作商",
        "shelf_life_days": 270,
    },
]


def random_date_between(start, end):
    # start 和 end 是“函数参数”，不是 PRODUCT_TEMPLATES 里的字段。
    # 谁调用这个函数，谁就要把 start 和 end 传进来。
    # 例如下面第 64 行调用时：
    # random_date_between(date(2025, 1, 1), date(2026, 7, 1))
    # 这时 start = 2025-01-01，end = 2026-07-01。

    # date 对象可以直接相减，结果是一个 timedelta。
    # .days 表示两个日期之间相差多少天。
    # 比如 2026-07-01 减 2025-01-01，大约是 546 天。
    days = (end - start).days

    # random.randint(0, days) 会在 0 到 days 之间随机取一个整数。
    # timedelta(days=...) 表示“多少天的时间间隔”。
    # start + 随机天数 = start 和 end 之间的某一天。
    return start + timedelta(days=random.randint(0, days))


def make_product(index):
    # 从参数池 PRODUCT_TEMPLATES 中随机选一个商品模板。
    # template 会是某一个字典，比如“乳制品”那一组。
    template = random.choice(PRODUCT_TEMPLATES)

    # random.uniform(2, 30) 会随机生成 2 到 30 之间的小数。
    # round(..., 2) 表示保留 2 位小数。
    cost = round(random.uniform(2, 30), 2)

    # 售价 = 进价 * 一个随机倍率。
    # 这里的倍率在 1.25 到 1.8 之间，所以售价通常会高于进价。
    price = round(cost * random.uniform(1.25, 1.8), 2)

    # 从几个常见库存上限里随机选一个。
    max_stock = random.choice([60, 80, 100, 120, 160])

    # 当前库存随机生成，范围是 0 到库存上限。
    stock = random.randint(0, max_stock)

    # 随机生成生产日期：在 2025-01-01 到 2026-07-01 之间随机选一天。
    # 注意：这里的两个 date(...) 就是传给 random_date_between 的 start 和 end。
    production_date = random_date_between(date(2025, 1, 1), date(2026, 7, 1))

    # 采购日期 = 生产日期之后 1 到 20 天。
    purchase_date = production_date + timedelta(days=random.randint(1, 20))

    # 过期日期 = 生产日期 + 该分类的保质期天数。
    # shelf_life_days 来自 PRODUCT_TEMPLATES 中被选中的 template。
    expiry_date = production_date + timedelta(days=template["shelf_life_days"])

    # 这里固定“今天”为 2026-07-02，方便每次运行结果规则一致。
    # 真实系统里可以用 date.today()。
    today = date(2026, 7, 2)

    # 距离过期还有多少天。负数表示已经过期。
    days_to_expiry = (expiry_date - today).days

    # 根据库存和过期时间，判断商品状态。
    if stock == 0:
        lifecycle_status = "已售罄"
    elif days_to_expiry < 0:
        lifecycle_status = "待销毁"
    elif days_to_expiry <= 7:
        lifecycle_status = "临期"
    else:
        lifecycle_status = "正常"

    return {
        # f"SP{index:03d}" 表示把数字补成 3 位。
        # index = 1 -> SP001，index = 25 -> SP025。
        "code": f"SP{index:03d}",
        "barcode": f"6900000000{index:03d}",

        # 商品名和品牌继续从当前 template 里随机抽。
        "name": random.choice(template["names"]),
        "brand": random.choice(template["brands"]),

        # 分类、供应商来自当前 template。
        "category": template["category"],
        "supplier": template["supplier"],
        "cost": cost,
        "price": price,
        "stock": stock,
        "maxStock": max_stock,
        "productionDate": production_date.isoformat(),
        "purchaseDate": purchase_date.isoformat(),
        "expiryDate": expiry_date.isoformat(),
        "daysToExpiry": days_to_expiry,
        "lifecycleStatus": lifecycle_status,
        "active": lifecycle_status not in ["待销毁", "已售罄"],
    }


products = [make_product(i) for i in range(1, 101)]

with open("products_generated_day1.json", "w", encoding="utf-8") as file:
    json.dump(products, file, ensure_ascii=False, indent=2)

print("已生成 products_generated_day1.json，共 100 条商品。")
