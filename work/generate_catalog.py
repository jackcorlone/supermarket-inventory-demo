import json
import sqlite3
from pathlib import Path

out_dir = Path("outputs/supermarket-inventory")
out_dir.mkdir(parents=True, exist_ok=True)

categories = [
    ("乳制品", ["纯牛奶 250ml", "酸奶 180g", "高钙奶 1L", "儿童奶 200ml"], ["牧源", "晨光", "优乳"], "A 合作商", "🥛"),
    ("饮料", ["可乐 500ml", "橙汁 450ml", "矿泉水 550ml", "乌龙茶 500ml"], ["冰峰", "清泉", "乐汽"], "A 合作商", "🥤"),
    ("生鲜", ["鸡蛋 10枚", "西红柿 500g", "黄瓜 500g", "苹果 1kg"], ["农鲜", "绿园", "山禾"], "A 合作商", "🥚"),
    ("肉类", ["猪肉片 500g", "牛肉卷 300g", "鸡胸肉 500g", "火腿肠 240g"], ["鲜肉坊", "牧场源", "优鲜"], "B 合作商", "🥩"),
    ("冷冻", ["速冻水饺 500g", "汤圆 400g", "鸡块 500g", "冷冻玉米 350g"], ["冰仓", "家宴", "冻鲜"], "B 合作商", "❄"),
    ("食品", ["方便面 5连包", "薯片 90g", "饼干 120g", "面包 300g"], ["好味", "麦田", "脆乐"], "C 合作商", "🍜"),
    ("日用品", ["抽纸 3包", "洗衣液 2kg", "牙膏 120g", "洗发水 500ml"], ["家洁", "净白", "舒用"], "C 合作商", "▤"),
    ("粮油", ["大米 5kg", "食用油 5L", "面粉 2.5kg", "挂面 1kg"], ["谷仓", "金穗", "家厨"], "C 合作商", "🌾"),
]

products = []
for i in range(100):
    category, names, brands, supplier, icon = categories[i % len(categories)]
    name = names[(i // len(categories)) % len(names)]
    brand = brands[(i + i // 3) % len(brands)]
    sku = f"{category[:2].upper()}-{i + 1:04d}"
    barcode = f"690{20260702 + i:010d}"[:13]
    cost = round(2.0 + (i % 17) * 1.35 + (i % 5) * 0.18, 2)
    price = round(cost * (1.28 + (i % 6) * 0.04), 2)
    max_stock = 60 + (i % 7) * 20
    stock = max(0, int(max_stock * (0.12 + (i % 9) * 0.09)))
    products.append(
        {
            "code": f"SP{i + 1:03d}",
            "sku": sku,
            "barcode": barcode,
            "icon": icon,
            "name": name,
            "brand": brand,
            "category": category,
            "supplier": supplier,
            "cost": cost,
            "price": price,
            "stock": min(stock, max_stock),
            "maxStock": max_stock,
            "shelf": f"{chr(65 + (i % 8))}-{(i % 12) + 1:02d}",
            "active": True,
        }
    )

(out_dir / "products.json").write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")

db_path = out_dir / "inventory.sqlite"
if db_path.exists():
    db_path.unlink()

conn = sqlite3.connect(db_path)
conn.execute(
    """
    CREATE TABLE products (
      code TEXT PRIMARY KEY,
      sku TEXT NOT NULL,
      barcode TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      supplier TEXT NOT NULL,
      cost REAL NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL,
      max_stock INTEGER NOT NULL,
      shelf TEXT NOT NULL,
      active INTEGER NOT NULL
    )
    """
)
conn.executemany(
    """
    INSERT INTO products (
      code, sku, barcode, name, brand, category, supplier, cost, price, stock, max_stock, shelf, active
    ) VALUES (
      :code, :sku, :barcode, :name, :brand, :category, :supplier, :cost, :price, :stock, :maxStock, :shelf, :active
    )
    """,
    products,
)
conn.commit()
conn.close()

print(f"generated {len(products)} products")
