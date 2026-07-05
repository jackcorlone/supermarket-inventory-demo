const accounts = [
  {
    username: "admin",
    password: "admin123",
    name: "总部管理员",
    role: "管理员",
    permissions: "全部权限",
    lastLogin: "2026-07-02 14:10",
    status: "启用",
  },
  {
    username: "cashier",
    password: "user123",
    name: "前台收银",
    role: "普通用户",
    permissions: "商品查看、销售开单、库存问题上报",
    lastLogin: "2026-07-02 09:12",
    status: "启用",
  },
  {
    username: "stocker",
    password: "user123",
    name: "仓库人员",
    role: "普通用户",
    permissions: "商品查看、库存问题上报",
    lastLogin: "2026-07-01 18:42",
    status: "启用",
  },
];

const products = [];

const suppliers = [
  { id: "A", name: "A 合作商", category: "生鲜 / 乳制品", discount: 0.95 },
  { id: "B", name: "B 合作商", category: "肉类 / 冷冻", discount: 0.9 },
  { id: "C", name: "C 合作商", category: "日用品 / 食品", discount: 0.92 },
];

const todayOrders = [
  {
    id: "S20260702018",
    cashier: "cashier",
    items: "纯牛奶 250ml x 1",
    total: 4.5,
    time: "09:12",
  },
];

const purchaseOrders = [
  {
    id: "P20260702001",
    supplier: "C 合作商",
    productCode: "SP004",
    product: "抽纸 3包",
    quantity: 50,
    unitCost: 8.46,
    status: "待确认",
  },
];

const stockReports = [
  {
    id: "R20260702001",
    reporter: "cashier",
    product: "可乐 500ml",
    stock: 18,
    reason: "销售台提示库存偏低，请管理员确认补货",
    status: "待审批",
  },
];

const storageKey = "supermarket-inventory-demo-v4";
let catalogReady = false;
let productPage = 1;
const productPageSize = 12;

async function initializeCatalog() {
  if (catalogReady) return;

  try {
    const response = await fetch("products.json");
    const catalog = await response.json();
    products.splice(0, products.length, ...catalog);
  } catch {
    products.splice(0, products.length, {
      code: "SP001",
      sku: "MILK-0001",
      barcode: "6900000000012",
      icon: "🥛",
      name: "纯牛奶 250ml",
      brand: "示例品牌",
      category: "乳制品",
      supplier: "A 合作商",
      cost: 2.8,
      price: 4.5,
      stock: 42,
      maxStock: 100,
      shelf: "A-01",
      active: true,
    });
  }

  loadState();
  catalogReady = true;
}

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return;

  try {
    const state = JSON.parse(saved);
    if (Array.isArray(state.products)) products.splice(0, products.length, ...state.products);
    if (Array.isArray(state.todayOrders)) todayOrders.splice(0, todayOrders.length, ...state.todayOrders);
    if (Array.isArray(state.purchaseOrders)) purchaseOrders.splice(0, purchaseOrders.length, ...state.purchaseOrders);
    if (Array.isArray(state.stockReports)) stockReports.splice(0, stockReports.length, ...state.stockReports);
  } catch {
    localStorage.removeItem(storageKey);
  }
}

function saveState() {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      products,
      todayOrders,
      purchaseOrders,
      stockReports,
    })
  );
}

const titles = {
  dashboard: "功能首页",
  products: "商品管理",
  sales: "销售开单",
  inventory: "库存管理",
  purchase: "采购管理",
  users: "权限管理",
};

const subtitles = {
  dashboard: "查看今日经营概况和常用入口。",
  products: "查看商品基础信息、分类、进价和售价。",
  sales: "扫码或选择商品后开单收款，库存会自动扣减。",
  inventory: "管理员查看库存数量、剩余比例和预警状态。",
  purchase: "管理员按供应商、分类和数量创建采购计划。",
  users: "管理员查看账户数量、权限和最近登录时间。",
};

let currentAccount = null;
let saleItems = [];

const loginScreen = document.querySelector("#loginScreen");
const appShell = document.querySelector("#appShell");
const loginForm = document.querySelector("#loginForm");
const loginError = document.querySelector("#loginError");
const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");
const navList = document.querySelector("#navList");
const viewTitle = document.querySelector("#viewTitle");
const viewSubtitle = document.querySelector("#viewSubtitle");
const roleBadge = document.querySelector("#roleBadge");
const currentUser = document.querySelector("#currentUser");

function money(value) {
  return `¥ ${value.toFixed(2)}`;
}

function stockRatio(item) {
  return Math.round((item.stock / item.maxStock) * 100);
}

function stockAlerts() {
  return products.filter((item) => stockRatio(item) <= 20);
}

function canOpen(viewName) {
  if (!currentAccount) return false;
  if (currentAccount.role === "管理员") return true;
  return ["dashboard", "products", "sales"].includes(viewName);
}

function showSaleError(message, product) {
  const error = document.querySelector("#saleError");
  const reportButton = document.querySelector("#reportStockBtn");
  error.textContent = message;
  error.dataset.productCode = product?.code || "";
  error.classList.remove("hidden");
  reportButton.classList.toggle("hidden", currentAccount?.role === "管理员" || !product);
}

function clearSaleError() {
  const error = document.querySelector("#saleError");
  const reportButton = document.querySelector("#reportStockBtn");
  error.textContent = "";
  error.dataset.productCode = "";
  error.classList.add("hidden");
  reportButton.classList.add("hidden");
}

function renderDashboard() {
  const alerts = stockAlerts();
  document.querySelector("#alertCount").textContent = alerts.length;
  document.querySelector("#productCountMetric").textContent = products.filter((item) => item.active).length;
  document.querySelector("#categoryCountMetric").textContent = `${new Set(products.map((item) => item.category)).size} 个分类`;
  document.querySelector("#alertList").innerHTML =
    alerts
      .map(
        (item) => `
          <div class="alert-item danger">
            <div>
              <strong>${item.name}</strong>
              <small>当前 ${item.stock} / 上限 ${item.maxStock}，请及时补货</small>
            </div>
            <span class="alert-ratio">${stockRatio(item)}%</span>
          </div>
        `
      )
      .join("") || `<div class="alert-item"><div><strong>暂无库存告警</strong><small>所有商品库存都高于 20%</small></div></div>`;
  renderGlobalAlert(alerts);
}

function renderGlobalAlert(alerts = stockAlerts()) {
  const notice = document.querySelector("#globalStockNotice");
  if (alerts.length === 0) {
    notice.classList.add("hidden");
    notice.textContent = "";
    return;
  }

  notice.textContent = `库存告警：${alerts.map((item) => `${item.name} 剩余 ${stockRatio(item)}%`).join("，")}。`;
  notice.classList.remove("hidden");
}

function renderProducts() {
  renderProductFilters();
  const visibleProducts = filteredProducts();
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / productPageSize));
  productPage = Math.min(productPage, totalPages);
  const pageProducts = visibleProducts.slice((productPage - 1) * productPageSize, productPage * productPageSize);

  document.querySelector("#productRows").innerHTML = pageProducts
    .map(
      (item) => `
        <tr>
          <td>${item.code}</td>
          <td>${item.sku || "-"}</td>
          <td>${item.barcode || "-"}</td>
          <td>
            <div class="product-cell">
              <span class="product-thumb">${item.icon}</span>
              <div>
                <strong>${item.name}</strong>
                <small>${item.supplier || "未分配供应商"}</small>
              </div>
            </div>
          </td>
          <td>${item.brand || "-"}</td>
          <td>${item.category}</td>
          <td>${item.supplier || "-"}</td>
          <td>${money(item.cost)}</td>
          <td>${money(item.price)}</td>
          <td>${item.stock}</td>
          <td>${item.maxStock}</td>
          <td><span class="tag ok">${item.active ? "在售" : "停售"}</span></td>
        </tr>
      `
    )
    .join("");
  document.querySelector("#productSummary").textContent = `共 ${visibleProducts.length} 个商品，当前显示 ${pageProducts.length} 个`;
  document.querySelector("#productPageInfo").textContent = `第 ${productPage} / ${totalPages} 页`;
  document.querySelector("#prevProductPage").disabled = productPage <= 1;
  document.querySelector("#nextProductPage").disabled = productPage >= totalPages;

  document.querySelector("#saleProduct").innerHTML = products
    .filter((item) => item.active)
    .map((item) => `<option value="${item.code}">${item.brand || "无品牌"} ${item.name} - 库存 ${item.stock} - ${money(item.price)}</option>`)
    .join("");
}

function filteredProducts() {
  const search = document.querySelector("#productSearch")?.value.trim().toLowerCase() || "";
  const category = document.querySelector("#categoryFilter")?.value || "全部";
  const brand = document.querySelector("#brandFilter")?.value || "全部";

  return products.filter((item) => {
    const text = `${item.code} ${item.sku || ""} ${item.barcode || ""} ${item.name} ${item.brand || ""} ${item.category}`.toLowerCase();
    return (!search || text.includes(search)) && (category === "全部" || item.category === category) && (brand === "全部" || item.brand === brand);
  });
}

function renderProductFilters() {
  const categoryFilter = document.querySelector("#categoryFilter");
  const brandFilter = document.querySelector("#brandFilter");
  if (!categoryFilter || !brandFilter) return;

  const currentCategory = categoryFilter.value || "全部";
  const currentBrand = brandFilter.value || "全部";
  const categories = ["全部", ...new Set(products.map((item) => item.category).sort())];
  const brands = ["全部", ...new Set(products.map((item) => item.brand).filter(Boolean).sort())];

  categoryFilter.innerHTML = categories.map((item) => `<option value="${item}">${item}</option>`).join("");
  brandFilter.innerHTML = brands.map((item) => `<option value="${item}">${item}</option>`).join("");
  categoryFilter.value = categories.includes(currentCategory) ? currentCategory : "全部";
  brandFilter.value = brands.includes(currentBrand) ? currentBrand : "全部";
}

function renderInventory() {
  document.querySelector("#inventoryRows").innerHTML = products
    .map((item) => {
      const ratio = stockRatio(item);
      const lowStock = ratio <= 20;
      const tagClass = lowStock ? "danger" : "ok";
      const tagText = lowStock ? "库存告警" : "库存正常";

      return `
        <tr>
          <td>${item.name}</td>
          <td>${item.stock}</td>
          <td>${item.maxStock}</td>
          <td>${ratio}%</td>
          <td>${item.shelf}</td>
          <td><span class="tag ${tagClass}">${tagText}</span></td>
        </tr>
      `;
    })
    .join("");
}

function renderOrders() {
  document.querySelector("#orderRows").innerHTML = todayOrders
    .map(
      (order) => `
        <tr>
          <td>${order.id}</td>
          <td>${order.cashier}</td>
          <td>${order.items}</td>
          <td>${money(order.total)}</td>
          <td>${order.time}</td>
        </tr>
      `
    )
    .join("");
}

function renderPurchase() {
  document.querySelector("#supplierSelect").innerHTML = suppliers
    .map((supplier) => `<option value="${supplier.id}">${supplier.name} - ${supplier.category}</option>`)
    .join("");
  document.querySelector("#purchaseProduct").innerHTML = products
    .map((item) => `<option value="${item.code}">${item.brand || "无品牌"} ${item.name} - 当前库存 ${item.stock}</option>`)
    .join("");
  document.querySelector("#supplierList").innerHTML = suppliers
    .map(
      (supplier) => `
        <div class="supplier-item">
          <div>
            <strong>${supplier.name}</strong>
            <small>${supplier.category}</small>
          </div>
          <span class="tag ok">采购价 ${Math.round(supplier.discount * 100)}%</span>
        </div>
      `
    )
    .join("");
  document.querySelector("#purchaseRows").innerHTML = purchaseOrders
    .map(
      (order) => `
        <tr>
          <td>${order.id}</td>
          <td>${order.supplier}</td>
          <td>${order.product}</td>
          <td>${order.quantity}</td>
          <td>${money(order.unitCost)}</td>
          <td>${money(order.unitCost * order.quantity)}</td>
          <td><span class="tag warn">${order.status}</span></td>
          <td>${
            order.status === "待确认"
              ? `<button type="button" class="table-action" data-receive-purchase="${order.id}">确认入库</button>`
              : "已完成"
          }</td>
        </tr>
      `
    )
    .join("");
}

function renderUsers() {
  document.querySelector("#accountCount").textContent = accounts.length;
  document.querySelector("#userRows").innerHTML = accounts
    .map(
      (account) => `
        <tr>
          <td>${account.username}</td>
          <td>${account.name}</td>
          <td><span class="tag ${account.role === "管理员" ? "warn" : "ok"}">${account.role}</span></td>
          <td>${account.permissions}</td>
          <td>${account.lastLogin}</td>
          <td><span class="tag ok">${account.status}</span></td>
        </tr>
      `
    )
    .join("");
  renderReports();
}

function renderReports() {
  document.querySelector("#reportRows").innerHTML = stockReports
    .map(
      (report) => `
        <tr>
          <td>${report.id}</td>
          <td>${report.reporter}</td>
          <td>${report.product}</td>
          <td>${report.stock}</td>
          <td>${report.reason}</td>
          <td><span class="tag ${report.status === "待审批" ? "warn" : "ok"}">${report.status}</span></td>
          <td>${
            report.status === "待审批"
              ? `<button type="button" class="table-action" data-approve-report="${report.id}">审批并移交仓库</button>`
              : "已移交"
          }</td>
        </tr>
      `
    )
    .join("");
}

function renderSaleItems() {
  const total = saleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  document.querySelector("#saleRows").innerHTML =
    saleItems
      .map(
        (item) => `
          <tr>
            <td>${item.name}</td>
            <td>${item.quantity}</td>
            <td>${money(item.price)}</td>
            <td>${money(item.price * item.quantity)}</td>
          </tr>
        `
      )
      .join("") || `<tr><td colspan="4">暂无商品，请先加入订单。</td></tr>`;

  document.querySelector("#saleTotal").textContent = money(total);
}

function switchView(viewName) {
  if (!canOpen(viewName)) {
    return;
  }

  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  document.querySelector(`#${viewName}View`).classList.add("active");
  document.querySelectorAll(".nav-list button").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  viewTitle.textContent = titles[viewName];
  viewSubtitle.textContent = subtitles[viewName];
}

function enterApp(account) {
  currentAccount = account;
  account.lastLogin = new Date().toLocaleString("zh-CN", { hour12: false });

  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  roleBadge.textContent = account.role;
  currentUser.textContent = account.username;

  document.querySelectorAll("[data-admin-only], [data-admin-action]").forEach((element) => {
    element.classList.toggle("hidden", account.role !== "管理员");
  });
  document.querySelectorAll("[data-staff-only], [data-staff-action]").forEach((element) => {
    element.classList.toggle("hidden", account.role === "管理员");
  });

  renderDashboard();
  renderProducts();
  renderInventory();
  renderOrders();
  renderPurchase();
  renderUsers();
  renderSaleItems();
  clearSaleError();
  switchView("dashboard");
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await initializeCatalog();
  const account = accounts.find(
    (item) => item.username === usernameInput.value.trim() && item.password === passwordInput.value
  );

  if (!account) {
    loginError.textContent = "账号或密码错误。管理员：admin/admin123，普通用户：cashier/user123。";
    return;
  }

  loginError.textContent = "";
  enterApp(account);
});

document.querySelectorAll("[data-fill-user]").forEach((button) => {
  button.addEventListener("click", () => {
    const isAdmin = button.dataset.fillUser === "admin";
    usernameInput.value = isAdmin ? "admin" : "cashier";
    passwordInput.value = isAdmin ? "admin123" : "user123";
  });
});

navList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-view]");
  if (button) switchView(button.dataset.view);
});

document.querySelectorAll("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.jump));
});

document.querySelector("#productSearch").addEventListener("input", () => {
  productPage = 1;
  renderProducts();
});

document.querySelector("#categoryFilter").addEventListener("change", () => {
  productPage = 1;
  renderProducts();
});

document.querySelector("#brandFilter").addEventListener("change", () => {
  productPage = 1;
  renderProducts();
});

document.querySelector("#prevProductPage").addEventListener("click", () => {
  productPage = Math.max(1, productPage - 1);
  renderProducts();
});

document.querySelector("#nextProductPage").addEventListener("click", () => {
  productPage += 1;
  renderProducts();
});

document.querySelector("#homeBtn").addEventListener("click", () => {
  switchView("dashboard");
});

document.querySelector("#settingsBtn").addEventListener("click", () => {
  switchView(currentAccount.role === "管理员" ? "users" : "dashboard");
});

document.querySelector("#logoutBtn").addEventListener("click", () => {
  currentAccount = null;
  appShell.classList.add("hidden");
  loginScreen.classList.remove("hidden");
  saleItems = [];
  renderSaleItems();
  clearSaleError();
});

document.querySelector("#addProductBtn").addEventListener("click", () => {
  const next = products.length + 1;
  products.push({
    code: `SP${String(next).padStart(3, "0")}`,
    sku: `NEW-${String(next).padStart(4, "0")}`,
    barcode: `690999${String(next).padStart(7, "0")}`,
    icon: "□",
    name: `新商品 ${next}（待完善）`,
    brand: "待填写品牌",
    category: "未分配分类",
    supplier: "待分配供应商",
    cost: 3,
    price: 5.9,
    stock: 20,
    maxStock: 80,
    shelf: "F-01",
    active: true,
  });
  renderProducts();
  renderInventory();
  renderDashboard();
  renderPurchase();
  saveState();
});

document.querySelector("#addSaleItem").addEventListener("click", () => {
  const code = document.querySelector("#saleProduct").value;
  const quantity = Number(document.querySelector("#saleQuantity").value);
  const product = products.find((item) => item.code === code);

  if (!product || quantity < 1) return;
  const alreadyInCart = saleItems
    .filter((item) => item.code === product.code)
    .reduce((sum, item) => sum + item.quantity, 0);

  if (quantity + alreadyInCart > product.stock) {
    showSaleError(`库存不足：${product.name} 当前库存 ${product.stock}，本次最多还能购买 ${Math.max(0, product.stock - alreadyInCart)}。`, product);
    return;
  }

  clearSaleError();
  saleItems.push({ code: product.code, name: product.name, price: product.price, quantity });
  renderSaleItems();
});

document.querySelector("#checkoutBtn").addEventListener("click", () => {
  if (saleItems.length === 0) return;
  const insufficient = saleItems.find((saleItem) => {
    const product = products.find((item) => item.code === saleItem.code);
    return !product || saleItem.quantity > product.stock;
  });
  if (insufficient) {
    const product = products.find((item) => item.code === insufficient.code);
    showSaleError(`库存不足：${insufficient.name} 当前库存 ${product?.stock || 0}，无法完成收款。`, product);
    return;
  }

  const total = saleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = {
    id: `S${Date.now().toString().slice(-10)}`,
    cashier: currentAccount.username,
    items: saleItems.map((item) => `${item.name} x ${item.quantity}`).join("；"),
    total,
    time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }),
  };

  saleItems.forEach((saleItem) => {
    const product = products.find((item) => item.code === saleItem.code);
    if (product) product.stock = Math.max(0, product.stock - saleItem.quantity);
  });
  todayOrders.unshift(order);
  saleItems = [];
  renderDashboard();
  renderSaleItems();
  renderInventory();
  renderOrders();
  renderProducts();
  renderPurchase();
  clearSaleError();
  showStockToast();
  saveState();
  switchView(currentAccount.role === "管理员" ? "inventory" : "sales");
});

document.querySelector("#stockInBtn").addEventListener("click", () => {
  products.forEach((item) => {
    if (stockRatio(item) <= 20) item.stock = Math.min(item.maxStock, item.stock + 20);
  });
  renderDashboard();
  renderInventory();
  renderProducts();
  renderPurchase();
  saveState();
});

document.querySelector("#createPurchaseBtn").addEventListener("click", () => {
  const supplier = suppliers.find((item) => item.id === document.querySelector("#supplierSelect").value);
  const product = products.find((item) => item.code === document.querySelector("#purchaseProduct").value);
  const quantity = Number(document.querySelector("#purchaseQuantity").value);
  if (!supplier || !product || quantity < 1) return;

  const bulkDiscount = quantity >= 100 ? 0.88 : quantity >= 50 ? 0.94 : 1;
  const unitCost = product.cost * supplier.discount * bulkDiscount;
  purchaseOrders.unshift({
    id: `P${Date.now().toString().slice(-10)}`,
    supplier: supplier.name,
    productCode: product.code,
    product: product.name,
    quantity,
    unitCost,
    status: "待确认",
  });
  renderPurchase();
  saveState();
});

document.querySelector("#reportStockBtn").addEventListener("click", () => {
  const code = document.querySelector("#saleError").dataset.productCode;
  const product = products.find((item) => item.code === code);
  createStockReport(product, "销售开单时库存不足，请管理员审批补货");
});

document.querySelector("#quickReportBtn").addEventListener("click", () => {
  const product = stockAlerts()[0] || products.find((item) => item.stock === 0) || products[0];
  createStockReport(product, "普通用户在功能首页主动上报库存问题");
});

document.querySelector("#purchaseRows").addEventListener("click", (event) => {
  const button = event.target.closest("[data-receive-purchase]");
  if (!button) return;

  const order = purchaseOrders.find((item) => item.id === button.dataset.receivePurchase);
  const product = products.find((item) => item.code === order?.productCode) || products.find((item) => item.name === order?.product);
  if (!order || !product || order.status !== "待确认") return;

  product.stock = Math.min(product.maxStock, product.stock + order.quantity);
  order.status = "已入库";
  renderDashboard();
  renderProducts();
  renderInventory();
  renderPurchase();
  saveState();
});

document.querySelector("#reportRows").addEventListener("click", (event) => {
  const button = event.target.closest("[data-approve-report]");
  if (!button) return;

  const report = stockReports.find((item) => item.id === button.dataset.approveReport);
  if (!report) return;
  report.status = "已审批，移交仓库";
  renderReports();
  saveState();
});

function createStockReport(product, reason) {
  if (!product || !currentAccount || currentAccount.role === "管理员") return;
  stockReports.unshift({
    id: `R${Date.now().toString().slice(-10)}`,
    reporter: currentAccount.username,
    product: product.name,
    stock: product.stock,
    reason,
    status: "待审批",
  });
  renderReports();
  showSaleError(`已上报：${product.name} 当前库存 ${product.stock}，等待管理员审批。`, product);
  saveState();
}

function showStockToast() {
  const toast = document.querySelector("#stockToast");
  if (!toast) return;

  const alerts = stockAlerts();
  if (alerts.length === 0) {
    toast.classList.add("hidden");
    return;
  }

  renderGlobalAlert(alerts);
  toast.textContent = `库存告警：${alerts.map((item) => `${item.name} 剩余 ${stockRatio(item)}%`).join("，")}。`;
  toast.classList.remove("hidden");
}
