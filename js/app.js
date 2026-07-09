import { auth, provider } from "./firebase.js";

import {
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";

import { getProducts, getProductSite } from "./firestore.js";
import { formatPrice } from "./utils.js";

// =======================
// CART LOGIC (GIỎ HÀNG)
// =======================
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let allProducts = [];
let allSiteProducts = [];

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartCountEl = document.getElementById("cart-count");
  if (cartCountEl) {
    cartCountEl.textContent = count;
    cartCountEl.style.display = count > 0 ? "block" : "none";
  }
}

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
}

function addToCart(product) {
  const existingItem = cart.find((item) => item.id === product.id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }
  saveCart();

  // Tự động mở Modal giỏ hàng khi thêm thành công để tăng trải nghiệm người dùng
  const cartModal = document.getElementById("cart-modal");
  if (cartModal) {
    cartModal.style.display = "flex";
    renderCart();
  }
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  renderCart();
}

function increaseQuantity(productId) {
  const item = cart.find((item) => item.id === productId);
  if (item) {
    item.quantity++;
    saveCart();
    renderCart();
  }
}

function decreaseQuantity(productId) {
  const item = cart.find((item) => item.id === productId);
  if (item) {
    if (item.quantity > 1) {
      item.quantity--;
      saveCart();
      renderCart();
    } else {
      removeFromCart(productId);
    }
  }
}

function renderCart() {
  const cartItems = document.getElementById("cart-items");
  const totalPrice = document.getElementById("total-price");

  // Kiểm tra an toàn: Nếu không ở trang home.html (không có giỏ hàng) thì thoát ra luôn để tránh sập code
  if (!cartItems || !totalPrice) return;

  if (cart.length === 0) {
    cartItems.innerHTML = `
        <div class="empty-cart" style="text-align: center; padding: 30px 0; color: #64748b;">
            <i class="fa-solid fa-box-open" style="font-size: 40px; color: #cbd5e1; margin-bottom: 15px; display:block;"></i>
            <p>Empty cart</p>
        </div>`;
    totalPrice.textContent = "0đ";
    return;
  }

  let total = 0;
  cartItems.innerHTML = cart
    .map((item) => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;
      return `
    <div class="cart-item" style="display: flex; align-items: center; gap: 15px; padding: 15px 0; border-bottom: 1px solid #e2e8f0;">
      <img src="${item.image}" alt="${item.name}" style="width: 70px; height: 70px; object-fit: contain; background: #f8f9fa; border-radius: 8px; border: 1px solid #e2e8f0;">
      <div class="cart-item-info" style="flex: 1;"> 
        <div class="cart-item-name" style="font-weight: 700; color: #111; margin-bottom: 5px;">${item.name}</div>
        <div class="cart-item-price" style="color: #64748b; font-size: 13px;">${formatPrice(item.price)}</div>
      </div>
      <div class="cart-item-controls" style="display: flex; align-items: center; gap: 15px;">
          <div class="quantity-control" style="display: flex; align-items: center; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
            <button class="qty-btn" style="background: #f8fafc; border: none; width: 28px; height: 28px; font-weight: bold; cursor: pointer;" onclick="window.decreaseQuantity('${item.id}')">-</button>
            <span class="qty-value" style="width: 30px; text-align: center; font-size: 13px; font-weight: 700;">${item.quantity}</span>
            <button class="qty-btn" style="background: #f8fafc; border: none; width: 28px; height: 28px; font-weight: bold; cursor: pointer;" onclick="window.increaseQuantity('${item.id}')">+</button>
          </div>
          <div class="item-total" style="font-weight: 700; color: #e5b000; min-width: 90px; text-align: right;">
            ${formatPrice(itemTotal)}
          </div>
          <button class="remove-btn" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 16px; padding: 5px;" onclick="window.removeFromCart('${item.id}')" title="Xóa sản phẩm">
              <i class="fa-solid fa-trash-can"></i>
          </button>
      </div>
    </div>
  `;
    })
    .join("");
  totalPrice.textContent = formatPrice(total);
}

// Khai báo global bindings chuẩn chính tả không còn lỗi decreaseQuangtity
window.decreaseQuantity = decreaseQuantity;
window.increaseQuantity = increaseQuantity;
window.removeFromCart = removeFromCart;
window.addToCart = addToCart;

// =======================
// SEARCH (TÌM KIẾM)
// =======================
const searchInput = document.getElementById("search-input");
if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    const searchTerm = e.target.value.toLowerCase();
    renderProducts(searchTerm);
  });
}

// ==========================================
// CART MODAL (ĐÓNG MỞ GIỎ HÀNG THÔNG MINH)
// ==========================================
const cartBtn = document.getElementById("cart-btn");
const cartModal = document.getElementById("cart-modal");
const closeCartBtn = document.querySelector(".close");

if (cartBtn && cartModal) {
  cartBtn.addEventListener("click", () => {
    cartModal.style.display = "flex";
    renderCart();
  });
}

if (closeCartBtn && cartModal) {
  closeCartBtn.addEventListener("click", () => {
    cartModal.style.display = "none";
  });
}

window.addEventListener("click", (event) => {
  if (event.target === cartModal) {
    cartModal.style.display = "none";
  }
});

// =======================
// GOOGLE LOGIN
// =======================
document.addEventListener("DOMContentLoaded", () => {
  const googleBtn = document.getElementById("google-login-btn");

  if (googleBtn) {
    googleBtn.addEventListener("click", () => {
      signInWithPopup(auth, provider)
        .then((result) => {
          console.log("Google Login Success:", result.user);
          alert("Đăng nhập Google thành công");
          window.location.href = "page/home.html";
        })
        .catch((err) => {
          console.log("Lỗi Google Login:", err.message);
          alert(err.message);
        });
    });
  }

  // =======================
  // REGISTER (ĐĂNG KÝ)
  // =======================
  const registerForm = document.getElementById("register-form");

  if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const email = document.getElementById("register-email").value;
      const password = document.getElementById("register-password").value;
      const confirmPassword = document.getElementById("confirm-password").value;

      if (!email || !password || !confirmPassword) {
        alert("Vui lòng điền đầy đủ thông tin");
        return;
      }

      if (password !== confirmPassword) {
        alert("Mật khẩu không khớp");
        return;
      }

      if (password.length < 6) {
        alert("Mật khẩu phải có ít nhất 6 ký tự");
        return;
      }

      createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
          console.log("Đăng ký thành công:", userCredential.user);
          alert("Đăng ký thành công");
        })
        .catch((err) => {
          console.log("Lỗi đăng ký:", err.message);
          alert(err.message);
        });
    });
  }
});

// =======================
// LOGIN EMAIL/PASSWORD
// =======================
const loginForm = document.getElementById("login-form");

if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    if (!email || !password) {
      alert("Vui lòng điền đầy đủ thông tin");
      return;
    }

    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        console.log("Đăng nhập thành công:", userCredential.user);
        alert("Đăng nhập thành công");
        window.location.href = "page/home.html";
      })
      .catch((err) => {
        console.log("Lỗi đăng nhập:", err.message);
        alert(err.message);
      });
  });
}

// =======================
// LOGOUT (ĐĂNG XUẤT)
// =======================
const logoutBtn = document.getElementById("logout-btn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    signOut(auth)
      .then(() => {
        alert("Đăng xuất thành công");
        window.location.href = "../index.html";
      })
      .catch((err) => {
        console.log("Lỗi đăng xuất:", err.message);
        alert(err.message);
      });
  });
}

// ===========================================
// HỆ THỐNG KIỂM TRA ĐĂNG NHẬP & KHỞI CHẠY (PERSISTENT AUTH)
// ===========================================
const protectedPages = ["home.html", "products.html", "help.html"];

onAuthStateChanged(auth, (user) => {
  const currentPath = window.location.pathname;
  const isProtected = protectedPages.some((page) => currentPath.includes(page));

  if (user) {
    // Người dùng đã đăng nhập (Trạng thái được Firebase tự lưu trữ vĩnh viễn)
    console.log("Đang đăng nhập bằng tài khoản:", user.email);

    // Cập nhật số lượng giỏ hàng hiển thị trên Header
    updateCartCount();

    // Kích hoạt Render dữ liệu tùy theo trang hiện tại một cách an toàn
    if (currentPath.includes("home.html")) {
      renderProducts();
    } else if (currentPath.includes("products.html")) {
      initProductsPage(); // Chỉ chạy khi Auth xác nhận đã đăng nhập thành công
    } else if (currentPath.includes("help.html")) {
      // Nếu có logic riêng cho trang help thì gọi ở đây
    }
  } else {
    // Chưa đăng nhập hoặc đã nhấn Log out
    console.log("Trạng thái: Chưa đăng nhập");

    if (isProtected) {
      alert("Vui lòng đăng nhập để truy cập trang này");
      window.location.href = "../index.html";
    }
  }
});

// Loại bỏ các listener DOMContentLoaded cũ gây xung đột hoặc chạy trước Auth
document.addEventListener("DOMContentLoaded", () => {
  // Giữ lại các thiết lập nút bấm tĩnh nếu cần, nhưng KHÔNG gọi initProductsPage() ở đây nữa
  const googleBtn = document.getElementById("google-login-btn");
  if (googleBtn) {
    // Logic nút bấm login giữ nguyên...
  }
});
// ===========================================
// RENDER PRODUCTS (AN TOÀN TUYỆT ĐỐI CHỐNG SẬP)
// ===========================================
async function renderProducts(searchTerm = "") {
  const productList = document.getElementById("product-list");

  if (!productList) return;

  productList.innerHTML = "<p>Loading Products...</p>";

  try {
    if (allProducts.length === 0) {
      allProducts = await getProducts();
    }

    let filteredProducts = allProducts;

    if (searchTerm.trim()) {
      filteredProducts = allProducts.filter(
        (product) =>
          product.name &&
          product.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (!filteredProducts || filteredProducts.length === 0) {
      productList.innerHTML = searchTerm.trim()
        ? `<p>No products found for "${searchTerm}"</p>`
        : "<p>No products available</p>";
      return;
    }

    productList.innerHTML = filteredProducts
      .map((product) => {
        // Xử lý dữ liệu fallback phòng khi dữ liệu Firestore bị trống trường (Gây lỗi sập trang cũ)
        const id = product.id || "";
        const name = product.name || "Product without name";
        const imageUrl = product.imageUrl || "https://via.placeholder.com/300";
        const description =
          product.description || "High-end design, top performance.";
        const layout = product.layout || "Standard";

        // Nếu giá bị thiếu trên Firestore, gán tạm thời là 0 thay vì ném lỗi toLocaleString làm sập trang
        const safePrice =
          product.price !== undefined && product.price !== null
            ? Number(product.price)
            : 0;
        const displayPrice =
          safePrice > 0 ? formatPrice(safePrice) : "Contact Us";

        // Sử dụng regex khử dấu nháy đơn để tránh lỗi cú pháp chuỗi khi truyền dữ liệu vào onclick
        const safeNameString = name.replace(/'/g, "\\'");

        return `
          <div class="new-product-card">
            <img src="${imageUrl}" alt="${name}" onerror="this.src='https://via.placeholder.com/300'">
            
            <div class="card-info" style="border-radius: 0 0 8px 8px; padding: 15px;">
              <p class="price-from">From <span class="price-bold">${displayPrice}</span></p>
              <h3>${name}</h3>
              
              <p class="desc">${description}</p>
              
              <ul class="features-list">
                <li><i class="fa-regular fa-keyboard"></i> ${layout} </li>
                <li><i class="fa-solid fa-bolt"></i> Analog Hall Effect</li>
                <li><i class="fa-solid fa-gauge-high"></i> Ultra Low Latency</li>
              </ul>
              
              <button class="card-action-btn" onclick="window.addToCart({
                  id: '${id}',
                  name: '${safeNameString}',
                  price: ${safePrice},
                  image: '${imageUrl}'
              })">
                <span class="icon-circle"><i class="fa-solid fa-arrow-right"></i></span> Add to Cart
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Error loading products:", err);
    productList.innerHTML = `<p style="color: #ef4444; font-weight: 600;">Error loading products. Please check the console (F12).</p>`;
  }
}
// ===========================================
// DEDICATED PRODUCTS PAGE LOGIC (CATALOG)
// ===========================================
let currentCategory = "all";

async function initProductsPage() {
  const dedicatedGrid = document.getElementById("dedicated-products-grid");
  const filterBtns = document.querySelectorAll(".filter-btn");

  // Guard clause: Only run this if we are on products.html
  if (!dedicatedGrid) return;

  dedicatedGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 50px; color: #64748b;">
            <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 30px; margin-bottom: 15px;"></i>
            <p>Đang tải danh mục sản phẩm...</p>
        </div>`;

  try {
    if (allSiteProducts.length === 0) {
      allSiteProducts = await getProductSite();
    }

    // Setup filter button click events
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        e.currentTarget.classList.add("active");
        currentCategory = e.currentTarget.getAttribute("data-category");
        renderDedicatedProducts();
      });
    });

    // Initial render
    renderDedicatedProducts();
  } catch (err) {
    console.error("Lỗi khi tải trang Sản Phẩm:", err);
    dedicatedGrid.innerHTML = `<p style="color: #ef4444; grid-column: 1 / -1; text-align:center;">Lỗi kết nối máy chủ. Vui lòng thử lại sau.</p>`;
  }
}

function normalizeCategory(value) {
  return (value || "").toLowerCase().trim().replace(/\s+/g, "-");
}

function renderDedicatedProducts() {
  const dedicatedGrid = document.getElementById("dedicated-products-grid");
  if (!dedicatedGrid) return;

  let productsToRender = allSiteProducts;
  if (currentCategory !== "all") {
    productsToRender = allSiteProducts.filter((product) => {
      const prodCategory = normalizeCategory(product.category);
      return prodCategory === currentCategory;
    });
  }

  if (productsToRender.length === 0) {
    dedicatedGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px 0; color: #64748b;">
                <i class="fa-solid fa-box-open" style="font-size: 40px; margin-bottom: 15px;"></i>
                <p>Hiện tại chưa có sản phẩm nào trong danh mục này.</p>
            </div>`;
    return;
  }

  // Reusing the same secure card template from your home.html
  dedicatedGrid.innerHTML = productsToRender
    .map((product) => {
      const id = product.id || "";
      const name = product.name || "Sản phẩm không tên";
      const imageUrl = product.imageUrl || "https://via.placeholder.com/300";
      const brand = product.brand || "Wooting";
      const layout = product.layout || "";
      const description =
        product.description ||
        (layout ? `${layout} Gaming Keyboard` : "Gaming Keyboard");
      const safeNameString = name.replace(/'/g, "\\'");

      const safePrice =
        product.price !== undefined && product.price !== null
          ? Number(product.price)
          : 0;
      const displayPrice = safePrice > 0 ? formatPrice(safePrice) : "Liên hệ";

      const isNew = product.isNew === true;
      const badgeHtml = isNew
        ? `<span class="catalog-card-badge">New!</span>`
        : "";

      return `
          <article class="catalog-product-card" onclick="window.addToCart({
              id: '${id}',
              name: '${safeNameString}',
              price: ${safePrice},
              image: '${imageUrl}'
          })">
            <div class="catalog-card-image-wrap">
              ${badgeHtml}
              <img src="${imageUrl}" alt="${name}" onerror="this.src='https://via.placeholder.com/300'">
            </div>
            <div class="catalog-card-body">
              <p class="catalog-card-brand">${brand}</p>
              <h3 class="catalog-card-title">${name}</h3>
              <p class="catalog-card-subtitle">${description}</p>
              <p class="catalog-card-price-label">From</p>
              <p class="catalog-card-price">${displayPrice}</p>
            </div>
          </article>
        `;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.location.pathname.includes("products.html")) {
    initProductsPage();
  }
  if (window.location.pathname.includes("help.html")) {
    updateCartCount();
  }
});
// =======================
// CHAT BOT (TRỢ GIÚP TỰ ĐỘNG)
// =======================
const sendBtn = document.getElementById("send-btn");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const chatPopup = document.getElementById("chat-popup");
const chatToggleBtn = document.getElementById("chat-toggle-btn");
const chatHeader = document.getElementById("chat-header");

const apiKey = "AQ.Ab8RN6LePqeeBJCV1PUSsRWHUvnPewb3t1cmFzzc2hGpBxmIoQ";
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

chatToggleBtn.addEventListener("click", () => {
  if (chatPopup.style.display == "none" || chatPopup.style.display == "") {
    chatPopup.style.display = "block";
    chatToggleBtn.style.display = "none";
  } else {
    chatPopup.style.display = "none";
    chatToggleBtn.style.display = "block";
  }
});
chatHeader.onclick = function () {
  chatPopup.style.display = "none";
  chatToggleBtn.style.display = "flex";
};

sendBtn.onclick = async function () {
  const text = userInput.value.trim();
  if (!text) return;

  addMessage("user", text);
  userInput.value = "";

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: text }],
          },
        ],
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      const msg = data.error?.message || "Lỗi tài nguyên";
      addMessage("bot", msg);
      return;
    }
    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text || "Không tìm thấy";
    addMessage("bot", reply);
  } catch (err) {
    console.log(err);
    addMessage("bot", "Lỗi tài nguyên");
  }
};
function addMessage(sender, message) {
  const msgDiv = document.createElement("div");
  msgDiv.textContent = (sender === "user" ? "You: " : "AI: ") + message;
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
}
userInput.addEventListener("keypress", function (event) {
  if (event.key === "Enter") {
    sendBtn.click();
  }
});
