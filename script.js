/* =========================================================
   CẤU HÌNH CỬA HÀNG (CHỈNH SỬA TẠI ĐÂY)
   ========================================================= */
const GOOGLE_SCRIPT_URL = "DÁN_LINK_APPS_SCRIPT_VÀO_ĐÂY";
const SHIPPING_FEE = 10000; // Phí giao hàng nội khu (VNĐ). Đổi thành 0 nếu miễn phí ship.

const SHOP_CART_STORAGE_KEY = "tiem_nha_nang_cart_v1";
const DELIVERY_METHOD_PICKUP = "Nhận trực tiếp tại quầy";
const DELIVERY_METHOD_SHIP = "Giao hàng (Ship nội khu)";

/* Ảnh dự phòng dạng SVG nếu link ảnh bên ngoài bị lỗi hoặc không có mạng */
const IMAGE_FALLBACK_SVG =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#ffedd5"/>
      <g fill="none" stroke="#ea580c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.65">
        <rect x="130" y="95" width="140" height="100" rx="14"/>
        <circle cx="170" cy="130" r="10"/>
        <path d="M135 178l42-38 35 30 22-20 31 28"/>
      </g>
      <text x="200" y="232" font-family="sans-serif" font-size="16" fill="#9a3412" text-anchor="middle">Ảnh sản phẩm</text>
    </svg>`
  );

/* =========================================================
   TRẠNG THÁI ỨNG DỤNG
   ========================================================= */
let activeCategory = "Tất cả";
let searchQuery = "";
let cart = []; // Mảng [{ id, quantity }]
let isSubmitting = false;

/* =========================================================
   THAM CHIẾU PHẦN TỬ DOM
   ========================================================= */
const els = {
  categoryFilters: document.getElementById("category-filters"),
  searchInput: document.getElementById("search-input"),
  productGrid: document.getElementById("product-grid"),
  emptyProducts: document.getElementById("empty-products"),
  footerYear: document.getElementById("footer-year"),

  headerCartBtn: document.getElementById("header-cart-btn"),
  headerCartCount: document.getElementById("header-cart-count"),
  floatingCartBtn: document.getElementById("floating-cart-btn"),
  floatingCartCount: document.getElementById("floating-cart-count"),
  floatingCartTotal: document.getElementById("floating-cart-total"),

  cartBackdrop: document.getElementById("cart-backdrop"),
  cartDrawer: document.getElementById("cart-drawer"),
  closeCartBtn: document.getElementById("close-cart-btn"),
  drawerCartCount: document.getElementById("drawer-cart-count"),
  cartItems: document.getElementById("cart-items"),
  cartEmpty: document.getElementById("cart-empty"),
  cartFooter: document.getElementById("cart-footer"),
  cartSubtotal: document.getElementById("cart-subtotal"),
  openCheckoutBtn: document.getElementById("open-checkout-btn"),
  clearCartBtn: document.getElementById("clear-cart-btn"),

  checkoutModal: document.getElementById("checkout-modal"),
  closeCheckoutBtn: document.getElementById("close-checkout-btn"),
  checkoutForm: document.getElementById("checkout-form"),
  checkoutItemsSummary: document.getElementById("checkout-items-summary"),
  customerName: document.getElementById("customer-name"),
  customerPhone: document.getElementById("customer-phone"),
  deliveryOptionFeeLabel: document.getElementById("delivery-option-fee-label"),
  pickupTimeGroup: document.getElementById("pickup-time-group"),
  pickupTime: document.getElementById("pickup-time"),
  deliveryAddressGroup: document.getElementById("delivery-address-group"),
  deliveryAddress: document.getElementById("delivery-address"),
  orderNote: document.getElementById("order-note"),
  checkoutSubtotal: document.getElementById("checkout-subtotal"),
  checkoutShipping: document.getElementById("checkout-shipping"),
  checkoutTotal: document.getElementById("checkout-total"),
  checkoutSubmitError: document.getElementById("checkout-submit-error"),
  submitOrderBtn: document.getElementById("submit-order-btn"),

  errorName: document.getElementById("error-name"),
  errorPhone: document.getElementById("error-phone"),
  errorPickupTime: document.getElementById("error-pickup-time"),
  errorAddress: document.getElementById("error-address"),

  successModal: document.getElementById("success-modal"),
  successDemoNote: document.getElementById("success-demo-note"),
  successOrderSummary: document.getElementById("success-order-summary"),
  closeSuccessBtn: document.getElementById("close-success-btn"),

  toastContainer: document.getElementById("toast-container")
};

/* =========================================================
   HÀM TIỆN ÍCH
   ========================================================= */
function formatVND(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("vi-VN") + "đ";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getProductById(productId) {
  return PRODUCTS.find((item) => item.id === productId) || null;
}

function getDetailedCartItems() {
  return cart
    .map((entry) => {
      const product = getProductById(entry.id);
      if (!product) return null;
      return {
        ...product,
        quantity: entry.quantity,
        lineTotal: product.price * entry.quantity
      };
    })
    .filter(Boolean);
}

function getCartSubtotal() {
  return getDetailedCartItems().reduce((sum, item) => sum + item.lineTotal, 0);
}

function getTotalQuantity() {
  return getDetailedCartItems().reduce((sum, item) => sum + item.quantity, 0);
}

function getSelectedDeliveryMethod() {
  const checked = document.querySelector('input[name="deliveryMethod"]:checked');
  return checked ? checked.value : DELIVERY_METHOD_PICKUP;
}

function getCurrentShippingFee() {
  return getSelectedDeliveryMethod() === DELIVERY_METHOD_SHIP ? SHIPPING_FEE : 0;
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className =
    "toast-item px-4 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-medium shadow-lg flex items-center gap-2";
  toast.innerHTML = `
    <span class="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </span>
    <span>${escapeHtml(message)}</span>
  `;
  els.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 2650);
}

function bumpBadge(el) {
  el.classList.remove("badge-bump");
  void el.offsetWidth;
  el.classList.add("badge-bump");
}

function syncBodyScrollLock() {
  const anyOverlayOpen =
    els.cartDrawer.classList.contains("is-open") ||
    !els.checkoutModal.classList.contains("hidden") ||
    !els.successModal.classList.contains("hidden");
  document.body.style.overflow = anyOverlayOpen ? "hidden" : "";
}

/* =========================================================
   LƯU TRỮ GIỎ HÀNG (LOCALSTORAGE)
   ========================================================= */
function loadCart() {
  try {
    const raw = localStorage.getItem(SHOP_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          getProductById(item.id) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
      )
      .map((item) => ({ id: item.id, quantity: item.quantity }));
  } catch (err) {
    console.warn("Không thể đọc giỏ hàng từ localStorage:", err);
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(SHOP_CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (err) {
    console.warn("Không thể lưu giỏ hàng vào localStorage:", err);
  }
}

/* =========================================================
   HIỂN THỊ DANH MỤC & SẢN PHẨM
   ========================================================= */
function getCategories() {
  const unique = [];
  PRODUCTS.forEach((product) => {
    const cat = (product.category || "Khác").trim();
    if (!unique.includes(cat)) {
      unique.push(cat);
    }
  });
  return ["Tất cả", ...unique];
}

function renderCategoryFilters() {
  const categories = getCategories();
  els.categoryFilters.innerHTML = categories
    .map((category) => {
      const isActive = category === activeCategory;
      const classes = isActive
        ? "bg-orange-600 text-white border-orange-600 shadow-sm"
        : "bg-white text-stone-700 border-stone-200 hover:border-orange-300 hover:text-orange-600";
      return `
        <button
          type="button"
          role="tab"
          aria-selected="${isActive}"
          data-category="${escapeHtml(category)}"
          class="category-btn px-4 py-2 rounded-full text-sm font-semibold border whitespace-nowrap transition-all cursor-pointer ${classes}"
        >
          ${escapeHtml(category)}
        </button>
      `;
    })
    .join("");
}

function renderProducts() {
  const keyword = searchQuery.trim().toLowerCase();
  const filtered = PRODUCTS.filter((product) => {
    const matchCategory = activeCategory === "Tất cả" || product.category === activeCategory;
    if (!matchCategory) return false;
    if (!keyword) return true;
    const haystack = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    return haystack.includes(keyword);
  });

  if (filtered.length === 0) {
    els.productGrid.innerHTML = "";
    els.emptyProducts.classList.remove("hidden");
    return;
  }

  els.emptyProducts.classList.add("hidden");
  els.productGrid.innerHTML = filtered
    .map(
      (product) => `
      <article class="product-card bg-white rounded-2xl border border-stone-200/80 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
        <div class="relative aspect-[4/3] bg-orange-50 overflow-hidden">
          <img
            src="${escapeHtml(product.image)}"
            alt="${escapeHtml(product.name)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${IMAGE_FALLBACK_SVG}'"
            class="w-full h-full object-cover"
          />
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-stone-700 text-xs font-semibold shadow-sm">
            ${escapeHtml(product.category)}
          </span>
        </div>

        <div class="p-4 sm:p-5 flex-1 flex flex-col">
          <h3 class="text-base font-bold text-stone-900 leading-snug">
            ${escapeHtml(product.name)}
          </h3>
          <p class="mt-1.5 text-sm text-stone-500 line-clamp-2 leading-relaxed flex-1">
            ${escapeHtml(product.description)}
          </p>

          <div class="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
            <span class="text-lg font-bold text-orange-600">
              ${formatVND(product.price)}
            </span>
            <button
              type="button"
              data-add-id="${escapeHtml(product.id)}"
              class="add-to-cart-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer shrink-0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Thêm vào giỏ
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

/* =========================================================
   THAO TÁC & HIỂN THỊ GIỎ HÀNG
   ========================================================= */
function addToCart(productId) {
  const product = getProductById(productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ id: productId, quantity: 1 });
  }

  saveCart();
  renderCart();
  bumpBadge(els.headerCartCount);
  bumpBadge(els.floatingCartCount);
  showToast(`Đã thêm "${product.name}" vào giỏ`);
}

function updateQuantity(productId, delta) {
  const index = cart.findIndex((item) => item.id === productId);
  if (index === -1) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  renderCart();
}

function clearCart() {
  cart = [];
  saveCart();
  renderCart();
}

function renderCart() {
  const items = getDetailedCartItems();
  const totalQty = getTotalQuantity();
  const subtotal = getCartSubtotal();

  els.headerCartCount.textContent = String(totalQty);
  els.floatingCartCount.textContent = String(totalQty);
  els.drawerCartCount.textContent = String(totalQty);
  els.floatingCartTotal.textContent = formatVND(subtotal);
  els.cartSubtotal.textContent = formatVND(subtotal);

  if (items.length === 0) {
    els.cartItems.innerHTML = "";
    els.cartEmpty.classList.remove("hidden");
    els.cartFooter.classList.add("hidden");
    return;
  }

  els.cartEmpty.classList.add("hidden");
  els.cartFooter.classList.remove("hidden");

  els.cartItems.innerHTML = items
    .map(
      (item) => `
      <div class="flex gap-3 p-3 rounded-xl bg-white border border-stone-200/90 shadow-sm">
        <img
          src="${escapeHtml(item.image)}"
          alt="${escapeHtml(item.name)}"
          onerror="this.onerror=null;this.src='${IMAGE_FALLBACK_SVG}'"
          class="w-16 h-16 rounded-lg object-cover bg-orange-50 shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <h4 class="text-sm font-semibold text-stone-900 leading-snug truncate">
              ${escapeHtml(item.name)}
            </h4>
            <button
              type="button"
              data-action="remove"
              data-id="${escapeHtml(item.id)}"
              aria-label="Xóa ${escapeHtml(item.name)}"
              class="text-stone-400 hover:text-red-500 p-0.5 transition-colors cursor-pointer shrink-0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3m-9 0h10" />
              </svg>
            </button>
          </div>
          <p class="text-xs text-stone-500 mt-0.5">${formatVND(item.price)} / món</p>

          <div class="mt-2.5 flex items-center justify-between gap-2">
            <div class="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
              <button
                type="button"
                data-action="decrease"
                data-id="${escapeHtml(item.id)}"
                aria-label="Giảm số lượng ${escapeHtml(item.name)}"
                class="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-orange-100 hover:text-orange-700 font-bold transition-colors cursor-pointer"
              >
                −
              </button>
              <span class="min-w-[28px] text-center text-xs font-bold text-stone-900">
                ${item.quantity}
              </span>
              <button
                type="button"
                data-action="increase"
                data-id="${escapeHtml(item.id)}"
                aria-label="Tăng số lượng ${escapeHtml(item.name)}"
                class="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-orange-100 hover:text-orange-700 font-bold transition-colors cursor-pointer"
              >
                +
              </button>
            </div>
            <span class="text-sm font-bold text-orange-600">
              ${formatVND(item.lineTotal)}
            </span>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function openCartDrawer() {
  els.cartBackdrop.classList.add("is-open");
  els.cartDrawer.classList.add("is-open");
  syncBodyScrollLock();
}

function closeCartDrawer() {
  els.cartBackdrop.classList.remove("is-open");
  els.cartDrawer.classList.remove("is-open");
  syncBodyScrollLock();
}

/* =========================================================
   FORM ĐẶT HÀNG & THANH TOÁN
   ========================================================= */
function clearValidationErrors() {
  [els.errorName, els.errorPhone, els.errorPickupTime, els.errorAddress].forEach((el) => {
    el.textContent = "";
    el.classList.add("hidden");
  });
  [els.customerName, els.customerPhone, els.pickupTime, els.deliveryAddress].forEach((input) => {
    input.classList.remove("border-red-400", "focus:border-red-500", "focus:ring-red-500/20");
  });
  els.checkoutSubmitError.textContent = "";
  els.checkoutSubmitError.classList.add("hidden");
}

function showFieldError(inputEl, errorEl, message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
  inputEl.classList.add("border-red-400", "focus:border-red-500", "focus:ring-red-500/20");
}

function clearFieldError(inputEl, errorEl) {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
  inputEl.classList.remove("border-red-400", "focus:border-red-500", "focus:ring-red-500/20");
}

function updateDeliveryFieldsUI() {
  const method = getSelectedDeliveryMethod();
  const isShip = method === DELIVERY_METHOD_SHIP;

  els.pickupTimeGroup.classList.toggle("hidden", isShip);
  els.deliveryAddressGroup.classList.toggle("hidden", !isShip);

  // Xóa lỗi ẩn khi chuyển hình thức
  if (isShip) {
    clearFieldError(els.pickupTime, els.errorPickupTime);
  } else {
    clearFieldError(els.deliveryAddress, els.errorAddress);
  }

  updateCheckoutTotals();
}

function updateCheckoutTotals() {
  const subtotal = getCartSubtotal();
  const shippingFee = getCurrentShippingFee();
  const total = subtotal + shippingFee;

  els.checkoutSubtotal.textContent = formatVND(subtotal);
  els.checkoutShipping.textContent = shippingFee === 0 ? "0đ (Miễn phí)" : formatVND(shippingFee);
  els.checkoutShipping.classList.toggle("text-emerald-600", shippingFee === 0);
  els.checkoutShipping.classList.toggle("text-stone-800", shippingFee > 0);
  els.checkoutTotal.textContent = formatVND(total);
}

function renderCheckoutItemsSummary() {
  const items = getDetailedCartItems();
  els.checkoutItemsSummary.innerHTML = items
    .map(
      (item) => `
      <div class="flex items-start justify-between gap-3">
        <span class="min-w-0">
          ${escapeHtml(item.name)}
          <span class="font-semibold text-orange-600">x${item.quantity}</span>
        </span>
        <span class="font-medium text-stone-800 shrink-0">${formatVND(item.lineTotal)}</span>
      </div>
    `
    )
    .join("");
}

function openCheckoutModal() {
  if (getDetailedCartItems().length === 0) {
    showToast("Giỏ hàng đang trống, vui lòng chọn món trước");
    return;
  }

  els.deliveryOptionFeeLabel.textContent =
    SHIPPING_FEE > 0 ? `Phí ship: ${formatVND(SHIPPING_FEE)}` : "Phí ship: 0đ (Miễn phí)";

  clearValidationErrors();
  renderCheckoutItemsSummary();
  updateDeliveryFieldsUI();

  closeCartDrawer();
  els.checkoutModal.classList.remove("hidden");
  syncBodyScrollLock();
}

function closeCheckoutModal() {
  if (isSubmitting) return;
  els.checkoutModal.classList.add("hidden");
  syncBodyScrollLock();
}

function openSuccessModal(summaryData, isDemoMode) {
  els.successDemoNote.classList.toggle("hidden", !isDemoMode);

  const addressOrTimeLabel =
    summaryData.deliveryMethod === DELIVERY_METHOD_SHIP
      ? "Địa chỉ giao hàng"
      : "Khung giờ qua lấy";

  const noteRow = summaryData.note
    ? `
      <div class="flex justify-between gap-3 pt-2 border-t border-stone-200/70">
        <span class="text-stone-500 shrink-0">Ghi chú</span>
        <span class="text-right font-medium text-stone-800">${escapeHtml(summaryData.note)}</span>
      </div>
    `
    : "";

  els.successOrderSummary.innerHTML = `
    <div class="flex justify-between gap-3">
      <span class="text-stone-500 shrink-0">Khách hàng</span>
      <span class="text-right font-semibold text-stone-900">${escapeHtml(summaryData.customerName)}</span>
    </div>
    <div class="flex justify-between gap-3">
      <span class="text-stone-500 shrink-0">Số điện thoại</span>
      <span class="text-right font-medium text-stone-800">${escapeHtml(summaryData.phone)}</span>
    </div>
    <div class="flex justify-between gap-3">
      <span class="text-stone-500 shrink-0">Hình thức</span>
      <span class="text-right font-medium text-stone-800">${escapeHtml(summaryData.deliveryMethod)}</span>
    </div>
    <div class="flex justify-between gap-3">
      <span class="text-stone-500 shrink-0">${addressOrTimeLabel}</span>
      <span class="text-right font-medium text-stone-800">${escapeHtml(summaryData.addressOrTime)}</span>
    </div>
    <div class="pt-2 border-t border-stone-200/70">
      <span class="block text-stone-500 mb-1">Chi tiết món</span>
      <span class="block font-medium text-stone-800 leading-relaxed">${escapeHtml(summaryData.itemsSummary)}</span>
    </div>
    ${noteRow}
    <div class="flex justify-between gap-3 pt-2 border-t border-stone-200/70 text-base">
      <span class="font-bold text-stone-900">Tổng thanh toán</span>
      <span class="font-bold text-orange-600">${formatVND(summaryData.totalAmount)}</span>
    </div>
  `;

  els.successModal.classList.remove("hidden");
  syncBodyScrollLock();
}

function closeSuccessModal() {
  els.successModal.classList.add("hidden");
  syncBodyScrollLock();
}

function setSubmittingState(loading) {
  isSubmitting = loading;
  els.submitOrderBtn.disabled = loading;
  els.closeCheckoutBtn.disabled = loading;

  if (loading) {
    els.submitOrderBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span> Đang xử lý...`;
  } else {
    els.submitOrderBtn.textContent = "Đặt hàng";
  }
}

function validatePhone(rawPhone) {
  const cleaned = rawPhone.replace(/[\s.\-()]/g, "");
  // Chấp nhận số điện thoại Việt Nam bắt đầu bằng 0 hoặc +84, tổng 9-11 chữ số sau tiền tố
  return /^(0|\+84)[0-9]{8,10}$/.test(cleaned);
}

async function handleOrderSubmit(event) {
  event.preventDefault();
  if (isSubmitting) return;

  clearValidationErrors();

  const detailedItems = getDetailedCartItems();
  if (detailedItems.length === 0) {
    els.checkoutSubmitError.textContent = "Giỏ hàng đang trống. Vui lòng chọn thêm món trước khi đặt hàng.";
    els.checkoutSubmitError.classList.remove("hidden");
    return;
  }

  const customerName = els.customerName.value.trim();
  const phone = els.customerPhone.value.trim();
  const deliveryMethod = getSelectedDeliveryMethod();
  const isShip = deliveryMethod === DELIVERY_METHOD_SHIP;
  const addressOrTime = isShip ? els.deliveryAddress.value.trim() : els.pickupTime.value.trim();
  const note = els.orderNote.value.trim();

  let firstInvalid = null;

  if (!customerName) {
    showFieldError(els.customerName, els.errorName, "Vui lòng nhập họ và tên.");
    firstInvalid = firstInvalid || els.customerName;
  }

  if (!phone) {
    showFieldError(els.customerPhone, els.errorPhone, "Vui lòng nhập số điện thoại.");
    firstInvalid = firstInvalid || els.customerPhone;
  } else if (!validatePhone(phone)) {
    showFieldError(
      els.customerPhone,
      els.errorPhone,
      "Số điện thoại chưa đúng định dạng (ví dụ: 0912345678)."
    );
    firstInvalid = firstInvalid || els.customerPhone;
  }

  if (isShip && !addressOrTime) {
    showFieldError(
      els.deliveryAddress,
      els.errorAddress,
      "Vui lòng nhập địa chỉ chi tiết (tòa nhà/phòng/ngõ...)."
    );
    firstInvalid = firstInvalid || els.deliveryAddress;
  } else if (!isShip && !addressOrTime) {
    showFieldError(
      els.pickupTime,
      els.errorPickupTime,
      "Vui lòng chọn hoặc nhập khung giờ dự kiến qua lấy."
    );
    firstInvalid = firstInvalid || els.pickupTime;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  const subtotal = getCartSubtotal();
  const shippingFee = isShip ? SHIPPING_FEE : 0;
  const totalAmount = subtotal + shippingFee;
  const itemsSummary = detailedItems
    .map((item) => `${item.name} x${item.quantity}`)
    .join(", ");

  // Dữ liệu JSON gửi về Google Sheets đúng theo cấu trúc yêu cầu
  const payload = {
    customerName,
    phone,
    deliveryMethod,
    addressOrTime,
    itemsSummary,
    totalAmount,
    note
  };

  setSubmittingState(true);

  const isPlaceholderUrl =
    !GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL === "DÁN_LINK_APPS_SCRIPT_VÀO_ĐÂY";

  try {
    if (isPlaceholderUrl) {
      // Chế độ chạy thử khi chưa dán link Apps Script thật
      await new Promise((resolve) => setTimeout(resolve, 550));
      console.info("Đơn hàng (chế độ chạy thử - chưa cấu hình GOOGLE_SCRIPT_URL):", payload);
    } else {
      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const rawText = await response.text();
      if (rawText) {
        try {
          const data = JSON.parse(rawText);
          if (data && (data.status === "error" || data.result === "error")) {
            throw new Error(data.message || "Google Sheets trả về lỗi.");
          }
        } catch (parseErr) {
          // Bỏ qua nếu Apps Script trả về text thuần không phải JSON
          if (parseErr instanceof SyntaxError === false) {
            throw parseErr;
          }
        }
      }
    }

    // Đặt hàng thành công -> Xóa giỏ hàng, reset form, đóng modal và hiện thông báo
    clearCart();
    els.checkoutForm.reset();
    updateDeliveryFieldsUI();

    setSubmittingState(false);
    closeCheckoutModal();
    openSuccessModal(payload, isPlaceholderUrl);
  } catch (err) {
    console.error("Lỗi khi gửi đơn hàng:", err);
    setSubmittingState(false);
    els.checkoutSubmitError.textContent =
      "Gửi đơn hàng chưa thành công. Vui lòng kiểm tra kết nối mạng hoặc đường dẫn Google Apps Script rồi thử lại.";
    els.checkoutSubmitError.classList.remove("hidden");
  }
}

/* =========================================================
   GẮN SỰ KIỆN & KHỞI TẠO
   ========================================================= */
function bindEvents() {
  // Lọc danh mục
  els.categoryFilters.addEventListener("click", (event) => {
    const btn = event.target.closest(".category-btn");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    renderCategoryFilters();
    renderProducts();
  });

  // Tìm kiếm sản phẩm
  els.searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value;
    renderProducts();
  });

  // Thêm vào giỏ từ lưới sản phẩm (event delegation)
  els.productGrid.addEventListener("click", (event) => {
    const btn = event.target.closest(".add-to-cart-btn");
    if (!btn) return;
    addToCart(btn.dataset.addId);
  });

  // Mở / đóng Drawer giỏ hàng
  els.headerCartBtn.addEventListener("click", openCartDrawer);
  els.floatingCartBtn.addEventListener("click", openCartDrawer);
  els.closeCartBtn.addEventListener("click", closeCartDrawer);
  els.cartBackdrop.addEventListener("click", closeCartDrawer);

  // Tăng / giảm / xóa món trong Drawer (event delegation)
  els.cartItems.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "increase") updateQuantity(id, 1);
    else if (action === "decrease") updateQuantity(id, -1);
    else if (action === "remove") removeFromCart(id);
  });

  // Xóa toàn bộ giỏ hàng
  els.clearCartBtn.addEventListener("click", () => {
    if (cart.length === 0) return;
    if (window.confirm("Bạn có chắc muốn xóa toàn bộ sản phẩm trong giỏ hàng?")) {
      clearCart();
    }
  });

  // Mở / đóng Modal đặt hàng
  els.openCheckoutBtn.addEventListener("click", openCheckoutModal);
  els.closeCheckoutBtn.addEventListener("click", closeCheckoutModal);
  els.checkoutModal.addEventListener("click", (event) => {
    if (event.target === els.checkoutModal) closeCheckoutModal();
  });

  // Chuyển đổi hình thức nhận hàng
  document.querySelectorAll('input[name="deliveryMethod"]').forEach((radio) => {
    radio.addEventListener("change", updateDeliveryFieldsUI);
  });

  // Chọn nhanh khung giờ qua lấy
  document.querySelectorAll(".time-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      els.pickupTime.value = chip.dataset.timeChip;
      clearFieldError(els.pickupTime, els.errorPickupTime);
      els.pickupTime.focus();
    });
  });

  // Tự xóa thông báo lỗi khi người dùng nhập lại
  els.customerName.addEventListener("input", () =>
    clearFieldError(els.customerName, els.errorName)
  );
  els.customerPhone.addEventListener("input", () =>
    clearFieldError(els.customerPhone, els.errorPhone)
  );
  els.pickupTime.addEventListener("input", () =>
    clearFieldError(els.pickupTime, els.errorPickupTime)
  );
  els.deliveryAddress.addEventListener("input", () =>
    clearFieldError(els.deliveryAddress, els.errorAddress)
  );

  // Gửi form đặt hàng
  els.checkoutForm.addEventListener("submit", handleOrderSubmit);

  // Đóng Modal thành công
  els.closeSuccessBtn.addEventListener("click", closeSuccessModal);
  els.successModal.addEventListener("click", (event) => {
    if (event.target === els.successModal) closeSuccessModal();
  });

  // Phím Escape để đóng Drawer / Modal đang mở
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!els.successModal.classList.contains("hidden")) {
      closeSuccessModal();
    } else if (!els.checkoutModal.classList.contains("hidden")) {
      closeCheckoutModal();
    } else if (els.cartDrawer.classList.contains("is-open")) {
      closeCartDrawer();
    }
  });
}

function init() {
  if (els.footerYear) {
    els.footerYear.textContent = String(new Date().getFullYear());
  }
  cart = loadCart();
  renderCategoryFilters();
  renderProducts();
  renderCart();
  updateDeliveryFieldsUI();
  bindEvents();
}

init();
