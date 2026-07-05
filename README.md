# 超市进销存管理系统原型

这是一个本地静态网页原型，用于演示超市进销存流程：

- 登录
- 商品管理
- 销售开单
- 库存告警
- 采购管理
- 权限管理
- 商品 JSON 数据生成
- SQLite 本地数据库样例生成

## 运行方式

```bash
python3 -m http.server 4173 --directory outputs/supermarket-inventory
```

然后打开：

```text
http://127.0.0.1:4173/
```

## 演示账号

这些账号只用于本地演示，不是真实账号：

- 管理员：`admin` / `admin123`
- 普通用户：`cashier` / `user123`

## 数据说明

- `outputs/supermarket-inventory/products.json`：网页使用的 100 条模拟商品数据
- `work/generate_catalog.py`：生成商品 JSON 和 SQLite 的脚本
- `outputs/training/day1_product_generator.py`：数据生成训练脚本

`inventory.sqlite` 是本地生成文件，已通过 `.gitignore` 排除，不建议上传到 GitHub。
