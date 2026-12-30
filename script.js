// ==========================================================
// SHOPEASE: how the store works
// 1. Helpers   2. Cart   3. Top menu   4. Pages   5. Start
// The product list is in products.js
// ==========================================================

// ---------- 1. HELPERS ----------

// Read and save data in the browser
function load(key, fallback) {
  const saved = localStorage.getItem("se_" + key);
  return saved ? JSON.parse(saved) : fallback;
}

function save(key, value) {
  localStorage.setItem("se_" + key, JSON.stringify(value));
}

// Find one element on the page, for example find("#app")
function find(selector) {
  return document.querySelector(selector);
}

// Show a number as rupees
function money(amount) {
  return "₹" + amount.toLocaleString("en-IN");
}

// Stop typed text from being treated as HTML
function safe(text) {
  const box = document.createElement("div");
  box.textContent = text;
  return box.innerHTML.replace(/"/g, "&quot;");
}

// Small message at the bottom of the screen
function showMessage(text) {
  const toast = find("#toast");
  toast.textContent = text;
  toast.classList.add("on");
  setTimeout(() => toast.classList.remove("on"), 2000);
}

function getProduct(id) {
  return PRODUCTS.find((product) => product.id === Number(id));
}

// Stock left = stock in products.js minus what was already ordered
function stockLeft(product) {
  const sold = load("sold", {});
  return Math.max(0, product.stock - (sold[product.id] || 0));
}

function discount(product) {
  return Math.round((1 - product.price / product.oldPrice) * 100);
}

function currentUser() {
  return load("session", null);
}

// ---------- 2. CART ----------

// The cart is a list like [{ id: 1, qty: 2 }]
function getCart() {
  return load("cart", []).filter((item) => getProduct(item.id));
}

function saveCart(cart) {
  save("cart", cart);
  drawMenu(); // updates the number beside "Cart"
}

// Set how many of one product are in the cart (0 removes it)
function setQuantity(id, qty) {
  const product = getProduct(id);
  qty = Math.min(qty, stockLeft(product));
  const cart = getCart().filter((item) => item.id !== product.id);
  const position = getCart().findIndex((item) => item.id === product.id);

  if (qty > 0) {
    const newItem = { id: product.id, qty: qty };
    cart.splice(position === -1 ? cart.length : position, 0, newItem);
  }
  saveCart(cart);
}

function addToCart(id, amount) {
  const item = getCart().find((item) => item.id === Number(id));
  const already = item ? item.qty : 0;
  setQuantity(id, already + amount);
  showMessage("Added to cart");
}

// ---------- 3. TOP MENU ----------

function drawMenu() {
  const user = currentUser();
  const count = getCart().reduce((total, item) => total + item.qty, 0);

  let accountLinks = `
    <a class="l" href="#login">Login</a>
    <a class="btn sm" href="#register">Sign up</a>`;

  if (user) {
    accountLinks = `
      <a class="l" href="#orders">My Orders</a>
      <span class="l">Hi, ${safe(user.name)}</span>
      <a class="l" id="logout">Logout</a>`;
  }

  find("#nav").innerHTML = `
    <a class="logo" href="#home"><span class="lm">S</span>ShopEase</a>
    <a class="l" href="#home">Products</a>
    <span class="sp"></span>
    <a class="l" href="#cart">Cart<span class="bdg">${count}</span></a>
    ${accountLinks}`;

  if (user) {
    find("#logout").onclick = () => {
      save("session", null);
      drawMenu();
      location.hash = "home";
    };
  }
}

// ---------- 4. PAGES ----------

// One product box in the list
function productCard(product) {
  const soldOut = stockLeft(product) === 0;
  return `
    <div class="card">
      <a class="th" href="#product-${product.id}">
        <span class="off">-${discount(product)}%</span>
        <img src="${product.photo}" alt="${product.name}">
      </a>
      <div class="bd">
        <span class="cat">${product.category}</span>
        <strong>${product.name}</strong>
        <span class="rt">★ ${product.rating} (${product.reviews})</span>
        <span class="pr">${money(product.price)} <s>${money(product.oldPrice)}</s></span>
        <div class="ac">
          <a class="btn s sm" href="#product-${product.id}">Details</a>
          <button class="btn sm" data-add="${product.id}" ${soldOut ? "disabled" : ""}>
            ${soldOut ? "Sold out" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>`;
}

// HOME PAGE: change the banner text here
function homePage() {
  const categories = [...new Set(PRODUCTS.map((p) => p.category))];

  const tiles = categories.map((name) => {
    const example = PRODUCTS.find((p) => p.category === name);
    return `<button class="tile" data-category="${name}">
              <img src="${example.photo}" alt=""><span>${name}</span>
            </button>`;
  });

  find("#app").innerHTML = `
    <section class="hero">
      <div>
        <span class="tag">Year-end sale</span>
        <h2>Smart tech &amp; everyday essentials</h2>
        <p>Great prices on headphones, watches, bags and more.</p>
        <button class="btn" id="shopNow">Shop now</button>
      </div>
      <div class="hi">
        <img src="sh1.jpg" alt=""><img src="sh2.jpg" alt=""><img src="sh5.jpg" alt="">
      </div>
    </section>

    <div class="perks">
      <div><b>Free delivery</b><span>on orders over ₹999</span></div>
      <div><b>7-day returns</b><span>easy and hassle-free</span></div>
      <div><b>Cash on delivery</b><span>pay when it arrives</span></div>
      <div><b>Genuine products</b><span>1-year warranty</span></div>
    </div>

    <h2 class="sec">Shop by category</h2>
    <div class="tiles">${tiles.join("")}</div>

    <h2 class="sec" id="allProducts">All products</h2>
    <div class="tb">
      <input id="search" type="search" placeholder="Search products">
      <select id="category">
        <option value="">All categories</option>
        ${categories.map((name) => `<option>${name}</option>`).join("")}
      </select>
      <select id="sort">
        <option value="">Featured</option>
        <option value="low">Price: low to high</option>
        <option value="high">Price: high to low</option>
        <option value="rating">Top rated</option>
      </select>
    </div>
    <div class="grid" id="grid"></div>`;

  // Show products that match the search, category and sort boxes
  function showProducts() {
    const words = find("#search").value.toLowerCase();
    const category = find("#category").value;
    const sort = find("#sort").value;

    const list = PRODUCTS.filter((p) => {
      const rightCategory = category === "" || p.category === category;
      const rightWords = (p.name + p.about).toLowerCase().includes(words);
      return rightCategory && rightWords;
    });

    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);

    find("#grid").innerHTML = list.length
      ? list.map(productCard).join("")
      : "<p>No products found.</p>";
  }

  function scrollToProducts() {
    find("#allProducts").scrollIntoView({ behavior: "smooth" });
  }

  find("#search").oninput = showProducts;
  find("#category").onchange = showProducts;
  find("#sort").onchange = showProducts;
  find("#shopNow").onclick = scrollToProducts;

  document.querySelectorAll(".tile").forEach((tile) => {
    tile.onclick = () => {
      find("#category").value = tile.dataset.category;
      showProducts();
      scrollToProducts();
    };
  });

  showProducts();
}

// ONE PRODUCT PAGE
function productPage(id) {
  const product = getProduct(id);
  if (!product) return homePage();

  const left = stockLeft(product);

  find("#app").innerHTML = `
    <div class="panel det">
      <div class="th"><img src="${product.photo}" alt="${product.name}"></div>
      <div class="inf">
        <span class="cat">${product.category}</span>
        <h1>${product.name}</h1>
        <span class="rt">★ ${product.rating} (${product.reviews})</span>
        <span class="pr">${money(product.price)} <s>${money(product.oldPrice)}</s>
          <small class="offt">${discount(product)}% off</small></span>
        <p>${product.about}</p>
        <p class="${left ? "ok" : "no"}">${left ? `In stock (${left} available)` : "Out of stock"}</p>
        <div class="qr">
          <input type="number" id="qty" value="1" min="1" max="${left}">
          <button class="btn" id="add" ${left ? "" : "disabled"}>Add to cart</button>
        </div>
        <a href="#home">Back to products</a>
      </div>
    </div>`;

  find("#add").onclick = () => {
    const amount = Math.max(1, parseInt(find("#qty").value) || 1);
    addToCart(product.id, amount);
  };
}

// CART AND CHECKOUT PAGE
function cartPage() {
  const cart = getCart();
  const user = currentUser();

  if (cart.length === 0) {
    find("#app").innerHTML = `
      <h1>Shopping Cart</h1>
      <div class="panel empty">Your cart is empty.<br><br>
        <a class="btn" href="#home">Browse products</a></div>`;
    return;
  }

  let total = 0;
  const rows = cart.map((item) => {
    const product = getProduct(item.id);
    total += product.price * item.qty;
    return `
      <tr>
        <td><span class="mini"><img src="${product.photo}" alt=""></span> ${product.name}</td>
        <td data-l="Price">${money(product.price)}</td>
        <td data-l="Qty"><input type="number" min="1" value="${item.qty}" data-qty="${product.id}"></td>
        <td data-l="Subtotal">${money(product.price * item.qty)}</td>
        <td><button class="btn d sm" data-remove="${product.id}">Remove</button></td>
      </tr>`;
  });

  let checkout = `<p>Please log in to place your order.</p><a class="btn" href="#login">Login</a>`;
  if (user) {
    checkout = `
      <form id="checkout">
        <label>Full name</label><input id="fullName" value="${safe(user.name)}" required>
        <label>Shipping address</label><textarea id="address" rows="3" required></textarea>
        <label>Phone</label><input type="tel">
        <button class="btn">Place order</button>
        <p>Payment: cash on delivery (demo)</p>
      </form>`;
  }

  find("#app").innerHTML = `
    <h1>Shopping Cart</h1>
    <div class="two">
      <div class="panel">
        <table class="ct">
          <tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr>
          ${rows.join("")}
        </table>
        <div class="tot"><span>Total</span><span>${money(total)}</span></div>
      </div>
      <div class="panel"><h2>Checkout</h2>${checkout}</div>
    </div>`;

  document.querySelectorAll("[data-qty]").forEach((input) => {
    input.onchange = () => {
      setQuantity(input.dataset.qty, Math.max(1, parseInt(input.value) || 1));
      cartPage();
    };
  });

  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.onclick = () => {
      setQuantity(button.dataset.remove, 0);
      cartPage();
    };
  });

  if (user) {
    find("#checkout").onsubmit = (event) => {
      event.preventDefault(); // stop the page from reloading
      placeOrder(user, total);
    };
  }
}

function placeOrder(user, total) {
  const cart = getCart();
  const orders = load("orders", []);
  const sold = load("sold", {});

  orders.unshift({
    number: orders.length + 1001,
    email: user.email,
    date: new Date().toLocaleString(),
    name: find("#fullName").value,
    address: find("#address").value,
    total: total,
    items: cart.map((item) => ({
      name: getProduct(item.id).name,
      price: getProduct(item.id).price,
      qty: item.qty,
    })),
  });

  cart.forEach((item) => (sold[item.id] = (sold[item.id] || 0) + item.qty));

  save("orders", orders);
  save("sold", sold);
  saveCart([]);
  showMessage("Order placed!");
  location.hash = "orders";
}

// MY ORDERS PAGE
function ordersPage() {
  const user = currentUser();
  if (!user) return loginPage(false);

  const mine = load("orders", []).filter((o) => o.email === user.email && o.number);

  const boxes = mine.map((order) => `
    <div class="panel">
      <strong>Order #${order.number}</strong> (${order.date})
      ${order.items.map((i) => `<p>${i.name}: ${i.qty} × ${money(i.price)}</p>`).join("")}
      <div class="tot"><span>Total</span><span>${money(order.total)}</span></div>
      <p>Ship to: ${safe(order.name)}, ${safe(order.address)}</p>
    </div>`);

  find("#app").innerHTML = "<h1>My Orders</h1>" + (boxes.join("") || "<p>No orders yet.</p>");
}

// LOGIN AND REGISTER PAGE
// Demo only: the password is just encoded in this browser, not secured.
// A real website must check passwords on a server.
function loginPage(isRegister) {
  const title = isRegister ? "Create account" : "Login";

  find("#app").innerHTML = `
    <div class="panel auth">
      <h1>${title}</h1>
      <form id="loginForm">
        ${isRegister ? '<label>Full name</label><input id="name" required>' : ""}
        <label>Email</label><input id="email" type="email" required>
        <label>Password</label><input id="password" type="password" minlength="6" required>
        <button class="btn">${title}</button>
      </form>
      <p><a href="#${isRegister ? "login" : "register"}">
        ${isRegister ? "Already have an account? Login" : "New here? Create an account"}
      </a></p>
    </div>`;

  find("#loginForm").onsubmit = (event) => {
    event.preventDefault();
    const email = find("#email").value.trim().toLowerCase();
    const password = find("#password").value;
    const users = load("accounts", []);
    let user = users.find((u) => u.email === email);

    if (isRegister) {
      if (user) return showMessage("This email already has an account");
      user = { name: find("#name").value, email: email, password: btoa(encodeURIComponent(password)) };
      users.push(user);
      save("accounts", users);
    } else if (!user || user.password !== btoa(encodeURIComponent(password))) {
      return showMessage("Wrong email or password");
    }

    save("session", { name: user.name, email: user.email });
    drawMenu();
    location.hash = "home";
  };
}

// ---------- 5. START ----------

// Pick the page from the address, for example index.html#cart
function showPage() {
  const page = location.hash.slice(1);

  if (page.startsWith("product-")) productPage(page.split("-")[1]);
  else if (page === "cart") cartPage();
  else if (page === "orders") ordersPage();
  else if (page === "login") loginPage(false);
  else if (page === "register") loginPage(true);
  else homePage();

  window.scrollTo(0, 0);
}

// Any button with data-add puts that product in the cart
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(button.dataset.add, 1);
});

window.addEventListener("hashchange", showPage);
drawMenu();
showPage();
