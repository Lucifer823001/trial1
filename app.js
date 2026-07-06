/* ============================================================
   GULLY LABS × MUSCLEBLAZE — app logic
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const money = n => "₹" + Number(n).toLocaleString("en-IN");
  const CFG = window.GLMB_CONFIG || {};

  /* ---------------- Data ---------------- */
  const SNEAKER = {
    id: "flux-trainer",
    name: "GL×MB Flux Trainer",
    price: 8999,
    colorways: ["Meadow", "Bone", "Bloom", "Ember"],
    swatches: {
      "Meadow": "linear-gradient(135deg,#3f7a43 50%,#efe7d4 50%)",
      "Bone":   "linear-gradient(135deg,#efe7d4 50%,#c9a36a 50%)",
      "Bloom":  "linear-gradient(135deg,#6d1f35 50%,#f2ede1 50%)",
      "Ember":  "linear-gradient(135deg,#e8590c 50%,#141414 50%)"
    },
    // Real product photos
    hero: "shoe-lineup.jpg",     // full collection lineup on the hero
    images: {
      "Meadow": "shoe-green.jpg",
      "Bone":   "shoe-bone.jpg",
      "Bloom":  "shoe-bloom.jpg",
      "Ember":  "shoe-ember.jpg"
    },
    sizes: ["6", "7", "8", "9", "10", "11", "12"]
  };

  const FUEL = [
    { id: "whey", name: "Biozyme Whey Protein", sub: "1kg · Rich Chocolate · 25g protein/scoop", price: 2499, tag: "Bestseller", grad: "linear-gradient(135deg,#3b82f6,#17e0c4)", icon: "protein" },
    { id: "pre", name: "Pre-Workout 200", sub: "250g · Fruit Punch · 200mg caffeine", price: 1299, tag: "Energy", grad: "linear-gradient(135deg,#17e0c4,#5eead4)", icon: "bolt" },
    { id: "creatine", name: "Creatine Monohydrate", sub: "250g · Unflavoured · 3.4g/serve", price: 899, tag: "Strength", grad: "linear-gradient(135deg,#6366f1,#3b82f6)", icon: "cube" },
    { id: "bcaa", name: "BCAA Pro", sub: "450g · Watermelon · 7g BCAA", price: 1099, tag: "Recovery", grad: "linear-gradient(135deg,#0ea5e9,#17e0c4)", icon: "drop" }
  ];

  const TRAIN = [
    { day: "Mon / Thu", title: "Push + Power", items: ["Barbell bench press 5×5", "Overhead press 4×8", "Explosive push-ups 4×12", "Loaded carries 3×40m"] },
    { day: "Tue / Fri", title: "Pull + Grip", items: ["Weighted pull-ups 5×5", "Barbell row 4×8", "Battle ropes 4×30s", "Sled drag 4×20m"] },
    { day: "Wed / Sat", title: "Legs + Engine", items: ["Back squat 5×5", "Kettlebell swings 5×15", "Box jumps 4×8", "Assault bike intervals 8×20s"] }
  ];

  /* ---------------- Toast ---------------- */
  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------------- Cart (persisted) ---------------- */
  const CART_KEY = "glmb_cart";
  const ORDERS_KEY = "glmb_orders";
  let cart = load(CART_KEY, []);

  function load(k, fb) { try { return JSON.parse(localStorage.getItem(k)) || fb; } catch { return fb; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  function addToCart(item) {
    const key = item.id + (item.meta || "");
    const found = cart.find(c => c.key === key);
    if (found) found.qty += item.qty || 1;
    else cart.push({ key, id: item.id, name: item.name, price: item.price, meta: item.meta || "", emoji: item.emoji || "🛍️", qty: item.qty || 1 });
    save(CART_KEY, cart);
    renderCart();
    toast(item.name + " added to bag");
    bumpCart();
  }
  function setQty(key, delta) {
    const c = cart.find(x => x.key === key);
    if (!c) return;
    c.qty += delta;
    if (c.qty <= 0) cart = cart.filter(x => x.key !== key);
    save(CART_KEY, cart);
    renderCart();
  }
  function removeItem(key) { cart = cart.filter(x => x.key !== key); save(CART_KEY, cart); renderCart(); }
  const subtotal = () => cart.reduce((s, c) => s + c.price * c.qty, 0);
  const shipping = () => (subtotal() >= 9999 || subtotal() === 0 ? 0 : 149);
  const itemCount = () => cart.reduce((s, c) => s + c.qty, 0);

  /* ---- Coupon (won in The Arcade, or typed at checkout) ---- */
  const COUPON = { code: "GLMB10", pct: 10 };
  function couponActive() {
    if ((localStorage.getItem("glmb_coupon") || "") === COUPON.code) return true;
    const inp = $("#couponInput");
    return !!(inp && inp.value.trim().toUpperCase() === COUPON.code);
  }
  const discount = () => (couponActive() ? Math.round(subtotal() * COUPON.pct / 100) : 0);

  function bumpCart() {
    const el = $("#nav__cart") || $(".nav__cart");
    if (window.gsap && el) gsap.fromTo(el, { scale: 1 }, { scale: 1.18, yoyo: true, repeat: 1, duration: 0.15 });
  }

  function renderCart() {
    $("#cartCount").textContent = itemCount();
    const wrap = $("#cartItems");
    if (!cart.length) {
      wrap.innerHTML = '<p class="cart-empty">Your bag is empty.<br>Go cop the drop. 🔥</p>';
    } else {
      wrap.innerHTML = cart.map(c => `
        <div class="citem">
          <div class="citem__thumb" style="background:${c.thumb || 'var(--surface-2)'}">${c.emoji}</div>
          <div>
            <div class="citem__name">${c.name}</div>
            ${c.meta ? `<div class="citem__meta">${c.meta}</div>` : ""}
            <div class="citem__qty">
              <button data-dec="${c.key}" aria-label="decrease">−</button>
              <span>${c.qty}</span>
              <button data-inc="${c.key}" aria-label="increase">+</button>
            </div>
          </div>
          <div>
            <div class="citem__price">${money(c.price * c.qty)}</div>
            <button class="citem__rm" data-rm="${c.key}">remove</button>
          </div>
        </div>`).join("");
    }
    $("#cartSubtotal").textContent = money(subtotal());
    // checkout summary
    $("#sumItems") && ($("#sumItems").textContent = itemCount());
    const d = discount();
    const discRow = $("#sumDiscRow");
    if (discRow) { discRow.hidden = d === 0; $("#sumDisc").textContent = "−" + money(d); }
    $("#sumShip") && ($("#sumShip").textContent = money(shipping()));
    $("#sumTotal") && ($("#sumTotal").textContent = money(subtotal() - d + shipping()));
    updateTally();
  }

  // cart item button delegation
  $("#cartItems").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), rm = e.target.closest("[data-rm]");
    if (inc) setQty(inc.dataset.inc, 1);
    else if (dec) setQty(dec.dataset.dec, -1);
    else if (rm) removeItem(rm.dataset.rm);
  });

  /* ---------------- Cart drawer ---------------- */
  const drawer = $("#cart"), overlay = $("#drawerOverlay");
  function openCart() { drawer.classList.add("open"); overlay.classList.add("open"); }
  function closeCart() { drawer.classList.remove("open"); overlay.classList.remove("open"); }
  $("#openCart").addEventListener("click", openCart);
  $("#closeCart").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);

  /* ---------------- Render products ---------------- */
  // Sneaker colorways + sizes
  let currentCW = SNEAKER.colorways[0];
  let currentSize = "9";

  // shared colorway switch — keeps product + showcase swatches, photos and the 3D model in sync
  function applyColorway(name) {
    if (!SNEAKER.colorways.includes(name)) return;
    currentCW = name;
    $$("[data-cw]").forEach(s => s.classList.toggle("active", s.dataset.cw === name));
    const cn = $("#cwName"); if (cn) cn.textContent = name;
    if (window.GLMBShoe) window.GLMBShoe.setColorway(name);
    setColorwayMedia(name);            // swap real photos (defined below; falls back to 3D on error)
  }

  const cwWrap = $("#cwSwatches");
  SNEAKER.colorways.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "swatch magnetic" + (i === 0 ? " active" : "");
    b.style.background = SNEAKER.swatches[name] || "#333";
    b.setAttribute("data-cursor", "");
    b.setAttribute("data-cw", name);
    b.setAttribute("aria-label", name);
    b.addEventListener("click", () => applyColorway(name));
    cwWrap.appendChild(b);
  });
  $("#cwName").textContent = currentCW;

  const sizeWrap = $("#sizeList");
  SNEAKER.sizes.forEach(sz => {
    const b = document.createElement("button");
    b.className = "size magnetic" + (sz === currentSize ? " active" : "");
    b.textContent = sz;
    b.setAttribute("data-cursor", "");
    b.addEventListener("click", () => {
      currentSize = sz;
      $$(".size", sizeWrap).forEach(s => s.classList.remove("active"));
      b.classList.add("active");
    });
    sizeWrap.appendChild(b);
  });
  $("#sneakerPrice").textContent = SNEAKER.price.toLocaleString("en-IN");

  $("#addSneaker").addEventListener("click", () => {
    addToCart({ id: SNEAKER.id, name: SNEAKER.name, price: SNEAKER.price, meta: `${currentCW} · UK ${currentSize}`, emoji: "👟" });
  });

  // Fuel cards
  const icons = {
    protein: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M7 3h10l-1 4H8L7 3z"/><path d="M8 7h8l1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L8 7z"/><path d="M7.5 12h9"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="#0a0a0b" stroke="#0a0a0b" stroke-width="1.5"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    cube: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="#0a0a0b" stroke-width="1.8"><path d="M12 2s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>'
  };
  $("#fuelGrid").innerHTML = FUEL.map(f => `
    <article class="fcard" data-reveal>
      <div class="fcard__ico" style="background:${f.grad}">
        <span class="fcard__tag">${f.tag}</span>${icons[f.icon] || ""}
      </div>
      <div class="fcard__name">${f.name}</div>
      <div class="fcard__sub">${f.sub}</div>
      <div class="fcard__foot">
        <span class="fcard__price">${money(f.price)}</span>
        <button class="fcard__add magnetic" data-add="${f.id}" data-cursor="add" aria-label="Add ${f.name}">+</button>
      </div>
    </article>`).join("");
  $("#fuelGrid").addEventListener("click", e => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    const f = FUEL.find(x => x.id === btn.dataset.add);
    addToCart({ id: f.id, name: f.name, price: f.price, emoji: "💪" });
  });

  /* ---- MB Editions (co-branded customized pairs) ---- */
  const MB_EDITIONS = [
    { id: "mb-whey-court", name: "Whey Court MB", desc: "Bone base, MB-orange stitching. Ships with 5 whey sachets.", price: 9499, img: "shoe-bone.jpg" },
    { id: "mb-pump-runner", name: "Pump Runner MB", desc: "Ember flame edition. Ships with pre-workout shots ×4.", price: 9799, img: "shoe-ember.jpg" },
    { id: "mb-gainer-trainer", name: "Gainer Trainer MB", desc: "Bloom berry edition. Ships with creatine starter pack.", price: 9299, img: "shoe-bloom.jpg" }
  ];
  const mbeditGrid = $("#mbeditGrid");
  if (mbeditGrid) {
    mbeditGrid.innerHTML = MB_EDITIONS.map(m => `
      <article class="mcard" data-reveal>
        <div class="mcard__img"><span class="mcard__mb">MUSCLEBLAZE EDIT</span><img src="${m.img}" alt="${m.name}" loading="lazy" /></div>
        <div class="mcard__body">
          <div class="mcard__name">${m.name}</div>
          <p class="mcard__desc">${m.desc}</p>
          <div class="mcard__foot">
            <span class="mcard__price">${money(m.price)}</span>
            <button class="btn btn--primary btn--sm magnetic" data-mbadd="${m.id}" data-cursor="add">Add</button>
          </div>
        </div>
      </article>`).join("");
    mbeditGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-mbadd]");
      if (!btn) return;
      const m = MB_EDITIONS.find(x => x.id === btn.dataset.mbadd);
      addToCart({ id: m.id, name: m.name, price: m.price, meta: "MB Edition + fuel sachets", emoji: "🔥" });
    });
  }

  /* ---- GL×MB collab packs ---- */
  const PACKS = [
    { id: "pack-starter", tag: "FIRST TIMER", name: "Starter Stack", items: "Biozyme Whey 1kg · GL×MB Shaker · Training plan PDF", was: 3098, price: 2799, grad: "linear-gradient(135deg,#c8622f,#a34a1f)" },
    { id: "pack-shred", tag: "MOST POPULAR", name: "Shred Stack", items: "Whey 1kg · Pre-Workout · BCAA · GL×MB Gym Towel", was: 5196, price: 4499, grad: "linear-gradient(135deg,#6d1f35,#4a1424)" },
    { id: "pack-mass", tag: "BULK SEASON", name: "Mass Stack", items: "Whey 2kg · Creatine · Pre-Workout · GL×MB Duffel", was: 6396, price: 4999, grad: "linear-gradient(135deg,#3f7a43,#2c5730)" }
  ];
  const packsGrid = $("#packsGrid");
  if (packsGrid) {
    packsGrid.innerHTML = PACKS.map(p => `
      <article class="pcard" data-reveal style="background:${p.grad}">
        <span class="pcard__tag">${p.tag}</span>
        <div class="pcard__name">${p.name}</div>
        <p class="pcard__items">${p.items}</p>
        <div class="pcard__foot">
          <span class="pcard__price"><s>₹${p.was.toLocaleString("en-IN")}</s>${money(p.price)}</span>
          <button class="pcard__add magnetic" data-packadd="${p.id}" data-cursor="add">Add Pack</button>
        </div>
      </article>`).join("");
    packsGrid.addEventListener("click", e => {
      const btn = e.target.closest("[data-packadd]");
      if (!btn) return;
      const p = PACKS.find(x => x.id === btn.dataset.packadd);
      addToCart({ id: p.id, name: "GL×MB " + p.name, price: p.price, meta: p.items, emoji: "💪" });
    });
  }

  // Bundle
  $("#addBundle").addEventListener("click", () => {
    addToCart({ id: "complete-stack", name: "Complete Athlete Stack", price: 11299, meta: "Flux Trainer + Whey + Pre-Workout", emoji: "🔥" });
  });

  // Train cards
  $("#trainGrid").innerHTML = TRAIN.map(t => `
    <article class="tcard" data-reveal>
      <div class="tcard__day">${t.day}</div>
      <h3 class="tcard__title">${t.title}</h3>
      <ul class="tcard__list">${t.items.map(i => `<li>${i}</li>`).join("")}</ul>
    </article>`).join("");

  /* ---------------- Checkout ---------------- */
  const checkoutModal = $("#checkoutModal");
  const confirmModal = $("#confirmModal");
  function openModal(m) { m.classList.add("open"); m.setAttribute("aria-hidden", "false"); }
  function closeModal(m) { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); }

  $("#checkoutBtn").addEventListener("click", () => {
    if (!cart.length) { toast("Your bag is empty"); return; }
    renderCart();
    closeCart();
    openModal(checkoutModal);
  });
  $$("[data-close-modal]").forEach(el => el.addEventListener("click", () => closeModal(checkoutModal)));
  $$("[data-close-confirm]").forEach(el => el.addEventListener("click", () => closeModal(confirmModal)));

  $("#checkoutForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("#formErr"); err.textContent = "";
    const form = e.target;
    if (!form.checkValidity()) { err.textContent = "Please fill all required fields correctly."; form.reportValidity(); return; }
    if (!cart.length) { err.textContent = "Your bag is empty."; return; }

    const data = Object.fromEntries(new FormData(form).entries());
    const order = buildOrder(data);

    // persist locally
    const orders = load(ORDERS_KEY, []);
    orders.push(order);
    save(ORDERS_KEY, orders);

    // optional remote (Google Sheets via Apps Script)
    const btn = $("#placeOrder");
    btn.disabled = true; btn.textContent = "Placing…";
    if (CFG.ORDER_WEBHOOK_URL) {
      try {
        await fetch(CFG.ORDER_WEBHOOK_URL, {
          method: "POST", mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(order)
        });
      } catch (e) { /* offline / not configured — local copy still saved */ }
    }
    btn.disabled = false; btn.textContent = "Place Order";

    // clear cart
    cart = []; save(CART_KEY, cart); renderCart();
    form.reset();
    closeModal(checkoutModal);
    showConfirm(order);
  });

  function buildOrder(data) {
    const id = "GLMB-" + Date.now().toString(36).toUpperCase().slice(-6) + "-" + Math.floor(Math.random() * 900 + 100);
    return {
      orderId: id,
      date: new Date().toISOString(),
      name: data.name, email: data.email, phone: data.phone,
      address: data.address, city: data.city, state: data.state, pincode: data.pincode,
      payment: data.payment, notes: data.notes || "",
      items: cart.map(c => ({ name: c.name, meta: c.meta, qty: c.qty, price: c.price })),
      itemsText: cart.map(c => `${c.name}${c.meta ? " (" + c.meta + ")" : ""} ×${c.qty}`).join(" | "),
      subtotal: subtotal(),
      coupon: couponActive() ? COUPON.code : "",
      discount: discount(),
      shipping: shipping(),
      total: subtotal() - discount() + shipping(),
      status: "PLACED"
    };
  }

  function showConfirm(order) {
    $("#okOrderId").textContent = order.orderId;
    $("#okMeta").innerHTML = `${order.itemsText}<br>Total: <b>${money(order.total)}</b> · ${order.payment}<br>Ships to ${order.city}, ${order.state} — ${order.pincode}`;
    openModal(confirmModal);
    updateTally();
  }

  /* ---------------- Excel export ---------------- */
  function updateTally() {
    const n = load(ORDERS_KEY, []).length;
    const t = $("#orderTally");
    if (t) t.textContent = n + (n === 1 ? " order stored" : " orders stored");
  }
  $("#exportOrders").addEventListener("click", () => {
    const orders = load(ORDERS_KEY, []);
    if (!orders.length) { toast("No orders to export yet"); return; }
    if (typeof XLSX === "undefined") { toast("Excel library not loaded"); return; }

    // Sheet 1: one row per order
    const rows = orders.map(o => ({
      "Order ID": o.orderId,
      "Date": new Date(o.date).toLocaleString(),
      "Name": o.name, "Email": o.email, "Phone": o.phone,
      "Address": o.address, "City": o.city, "State": o.state, "Pincode": o.pincode,
      "Payment": o.payment, "Items": o.itemsText,
      "Subtotal": o.subtotal, "Coupon": o.coupon || "", "Discount": o.discount || 0,
      "Shipping": o.shipping, "Total": o.total,
      "Notes": o.notes, "Status": o.status
    }));
    // Sheet 2: one row per line item
    const lines = [];
    orders.forEach(o => o.items.forEach(it => lines.push({
      "Order ID": o.orderId, "Date": new Date(o.date).toLocaleString(), "Customer": o.name,
      "Product": it.name, "Variant": it.meta || "", "Qty": it.qty, "Unit Price": it.price, "Line Total": it.qty * it.price
    })));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Orders");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lines), "Line Items");
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `GLMB-orders-${stamp}.xlsx`);
    toast(`Exported ${orders.length} order(s) to Excel`);
  });

  /* ---------------- Custom cursor ---------------- */
  const dot = $("#cursorDot"), ring = $("#cursorRing"), label = $("#cursorLabel"), shoeCur = $("#cursorShoe");
  const finePointer = window.matchMedia("(pointer:fine)").matches;
  if (finePointer && window.gsap) {
    const xTo = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3" });
    const dxTo = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3" });
    const dyTo = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3" });
    gsap.set(shoeCur, { xPercent: -50, yPercent: -50 });
    const sxTo = gsap.quickTo(shoeCur, "x", { duration: 0.55, ease: "power3" });
    const syTo = gsap.quickTo(shoeCur, "y", { duration: 0.6, ease: "power3" });
    const rotTo = gsap.quickTo(shoeCur, "rotation", { duration: 0.4, ease: "power2" });
    let lastX = 0;
    window.addEventListener("mousemove", e => {
      xTo(e.clientX); yTo(e.clientY); dxTo(e.clientX); dyTo(e.clientY);
      sxTo(e.clientX + 20); syTo(e.clientY + 22);          // little sneaker trails the cursor
      const vx = e.clientX - lastX; lastX = e.clientX;
      rotTo(Math.max(-22, Math.min(22, -8 + vx * 1.2)));   // tips forward with motion
    });
    window.addEventListener("mousedown", () => ring.classList.add("is-down"));
    window.addEventListener("mouseup", () => ring.classList.remove("is-down"));

    const hoverSel = "a,button,[data-cursor],.swatch,.size,input,select";
    document.addEventListener("mouseover", e => {
      const t = e.target.closest(hoverSel);
      if (t) {
        ring.classList.add("is-hover");
        const txt = t.getAttribute("data-cursor");
        label.textContent = txt || "";
      }
    });
    document.addEventListener("mouseout", e => {
      if (e.target.closest(hoverSel)) { ring.classList.remove("is-hover"); label.textContent = ""; }
    });

    // Magnetic buttons
    $$(".magnetic").forEach(el => {
      el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - (r.left + r.width / 2);
        const my = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: mx * 0.3, y: my * 0.4, duration: 0.4, ease: "power3" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1,0.4)" }));
    });
  } else {
    dot.style.display = ring.style.display = shoeCur.style.display = "none";
  }

  /* ---------------- Nav scroll state ---------------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll); onScroll();

  /* ---------------- Init 3D shoes (before scroll animations reference them) ---------------- */
  let heroInst = null, sneakerInst = null;
  if (window.GLMBShoe) {
    const c1 = $("#shoeCanvas"), c2 = $("#shoeCanvas2");
    if (c1) heroInst = window.GLMBShoe.create(c1, { colorway: currentCW, autoSpeed: 1.6 });
    if (c2) sneakerInst = window.GLMBShoe.create(c2, { colorway: currentCW, autoSpeed: 1.0, zoom: true });
  }

  /* ---------------- GSAP reveals + counters ---------------- */
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    $$("[data-reveal]").forEach(el => {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 85%" }
      });
    });
    $$("[data-count]").forEach(el => {
      const end = +el.dataset.count;
      gsap.to({ v: 0 }, {
        v: end, duration: 1.6, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%" },
        onUpdate: function () { el.textContent = Math.round(this.targets()[0].v); }
      });
    });

    // --- Scroll-driven motion ---
    // scroll progress bar
    const prog = $("#scrollProg");
    gsap.to(prog, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

    // hero parallax: glow + shoe drift apart as you scroll
    gsap.to(".hero__glow", { yPercent: 40, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__shoe", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__content", { yPercent: -12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    // scroll-linked spin of the hero sneaker
    if (heroInst) {
      ScrollTrigger.create({
        trigger: ".hero", start: "top top", end: "bottom top", scrub: true,
        onUpdate: self => { heroInst.shoe.rotation.y = -0.5 + self.progress * Math.PI * 1.4; }
      });
    }

    // NOTE: fuel/train cards and section titles are revealed by the shared [data-reveal]
    // animation above. Do NOT add a second tween on the same elements — competing tweens
    // capture them mid-fade and lock them invisible (the "sections disappear" bug).

    // marquee reacts to scroll velocity
    const mTrack = $(".marquee__track");
    if (mTrack) {
      let baseX = 0;
      ScrollTrigger.create({
        start: 0, end: "max", scrub: true,
        onUpdate: self => { gsap.set(mTrack, { skewX: self.getVelocity() / 300 }); }
      });
    }

    // footer wordmark horizontal parallax
    gsap.to(".footer__big", { xPercent: -6, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom top", scrub: true } });

    // sneaker viz gentle rotate-in
    gsap.from("#sneakerViz", {
      opacity: 0, rotationY: 18, y: 40, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: "#sneakerViz", start: "top 82%" }
    });

  } else {
    $$("[data-reveal]").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
    $$("[data-count]").forEach(el => el.textContent = el.dataset.count);
    const prog = $("#scrollProg"); if (prog) prog.style.transform = "scaleX(1)";
  }

  /* ---------------- Showcase (click the shoe → 3D over athletes-in-action) ---------------- */
  const showcaseModal = $("#showcaseModal");
  let showcaseInst = null;

  // colorway mini-swatches inside the showcase
  const scw = $("#showcaseCw");
  if (scw) {
    SNEAKER.colorways.forEach((name, i) => {
      const b = document.createElement("button");
      b.className = "swatch magnetic" + (i === 0 ? " active" : "");
      b.style.background = SNEAKER.swatches[name] || "#333";
      b.setAttribute("data-cw", name);
      b.setAttribute("data-cursor", "");
      b.setAttribute("aria-label", name);
      b.addEventListener("click", () => applyColorway(name));
      scw.appendChild(b);
    });
  }

  function openShowcase() {
    openModal(showcaseModal);
    document.body.style.overflow = "hidden";
    const vid = $("#showcaseVideo");
    if (vid) { vid.play && vid.play().catch(() => {}); vid.onerror = () => { vid.style.display = "none"; }; }

    // Always the hovering 3D shoe over the animated track + gym environment
    const canvas = $("#showcaseCanvas"), img = $("#showcaseImg");
    if (img) img.hidden = true;
    canvas.style.display = "block";
    if (!showcaseInst && window.GLMBShoe) {
      showcaseInst = window.GLMBShoe.create(canvas, { colorway: currentCW, autoSpeed: 1.6, zoom: true, env: true, realShoe: true });
    }
    if (showcaseInst) showcaseInst.setColorway(window.GLMBShoe.COLORWAYS[currentCW]);
    $$("[data-cw]").forEach(s => s.classList.toggle("active", s.dataset.cw === currentCW));
  }
  function closeShowcase() {
    closeModal(showcaseModal);
    document.body.style.overflow = "";
    const vid = $("#showcaseVideo"); if (vid && vid.pause) vid.pause();
  }

  /* ---- Real-life scenes behind the shoe (track / gym / office) ---- */
  const SCENES = { track: "track.jpg", gym: "gym.jpg", office: "office.jpg" };
  function setScene(name) {
    const src = SCENES[name]; if (!src) return;
    const ph = $("#showcasePhoto");
    if (ph) ph.style.backgroundImage = `url('${src}')`;
    $$("#showcaseScenes .scene-chip").forEach(c => c.classList.toggle("active", c.dataset.scene === name));
  }
  const scenesWrap = $("#showcaseScenes");
  if (scenesWrap) scenesWrap.addEventListener("click", e => {
    const chip = e.target.closest("[data-scene]");
    if (chip) setScene(chip.dataset.scene);
  });
  setScene("track");   // default backdrop, preloaded before first open

  /* ---- Ambient floating MB supplements across the site ---- */
  (function ambientSupplements() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const JAR_SVG = `<svg viewBox="0 0 60 84" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="0" width="40" height="12" rx="4" fill="#14110c"/>
      <rect x="6" y="12" width="48" height="66" rx="10" fill="#c8622f"/>
      <rect x="6" y="56" width="48" height="14" fill="#14110c"/>
      <text x="30" y="42" text-anchor="middle" font-family="Arial" font-weight="900" font-size="20" fill="#fff">MB</text>
      <text x="30" y="67" text-anchor="middle" font-family="Arial" font-weight="700" font-size="8" fill="#fff">GL×MB FUEL</text>
    </svg>`;
    function spawn() {
      if ($$(".mb-floater").length >= 3) return;      // keep it subtle
      const el = document.createElement("div");
      el.className = "mb-floater";
      el.innerHTML = JAR_SVG;
      el.style.left = (4 + Math.random() * 90) + "vw";
      el.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
      el.style.animationDuration = (16 + Math.random() * 12) + "s";
      el.addEventListener("animationend", () => el.remove());
      document.body.appendChild(el);
    }
    setTimeout(spawn, 3500);
    setInterval(spawn, 9000);
  })();

  $("#openShowcase") && $("#openShowcase").addEventListener("click", e => { e.stopPropagation(); openShowcase(); });
  $("#closeShowcase") && $("#closeShowcase").addEventListener("click", closeShowcase);
  $("#showcaseAdd") && $("#showcaseAdd").addEventListener("click", () => {
    addToCart({ id: SNEAKER.id, name: SNEAKER.name, price: SNEAKER.price, meta: `${currentCW} · UK ${currentSize}`, emoji: "👟" });
  });

  // click (not drag) on a 3D shoe canvas opens the showcase
  function clickToOpen(canvas) {
    if (!canvas) return;
    let sx = 0, sy = 0, moved = false;
    canvas.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; moved = false; });
    canvas.addEventListener("pointermove", e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true; });
    canvas.addEventListener("pointerup", () => { if (!moved) openShowcase(); });
  }
  clickToOpen($("#shoeCanvas"));
  clickToOpen($("#shoeCanvas2"));

  // Escape closes showcase / cart / modals
  window.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (showcaseModal.classList.contains("open")) closeShowcase();
    else if (drawer.classList.contains("open")) closeCart();
    else if (checkoutModal.classList.contains("open")) closeModal(checkoutModal);
    else if (confirmModal.classList.contains("open")) closeModal(confirmModal);
  });

  /* ---------------- Real shoe photos (float + 3D tilt; auto-fallback to 3D model) ---------------- */
  const heroShoe = $("#heroShoe"), heroShoeImg = $("#heroShoeImg");
  const sneakerVizEl = $("#sneakerViz"), sneakerShoeImg = $("#sneakerShoeImg");
  const showcaseImgEl = $("#showcaseImg");

  function wirePhoto(img, container) {
    if (!img) return;
    img.addEventListener("load", () => {
      img.hidden = false;
      img.classList.add("show");
      if (container) container.classList.add("has-photo");
      if (window.gsap) gsap.fromTo(img, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
    });
    img.addEventListener("error", () => {            // file not there yet → keep the 3D model
      img.classList.remove("show");
      if (container) container.classList.remove("has-photo");
      img.removeAttribute("src");
    });
  }
  wirePhoto(heroShoeImg, heroShoe);
  wirePhoto(sneakerShoeImg, sneakerVizEl);
  // showcase is 3D-only now (hovering shoe + animated environment) — no photo wiring there
  if (heroShoeImg) heroShoeImg.addEventListener("load", () => {
    const h = $("#heroHint"); if (h) h.textContent = "hover to tilt · tap to explore";
  });

  // function declaration → hoisted, so applyColorway (defined earlier) can call it
  function setColorwayMedia(name) {
    const src = (SNEAKER.images || {})[name];
    if (!src) return;
    // hero shows the collection lineup; the product photo follows the colorway (showcase is 3D-only)
    if (sneakerShoeImg) sneakerShoeImg.src = src;
  }
  if (heroShoeImg && SNEAKER.hero) heroShoeImg.src = SNEAKER.hero;   // load the lineup on the hero

  // pseudo-3D tilt on pointer move
  function attachTilt(container, img, strength) {
    if (!container || !img || !window.gsap) return;
    strength = strength || 14;
    container.addEventListener("pointermove", e => {
      if (!img.classList.contains("show")) return;
      const r = container.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      gsap.to(img, { rotationY: dx * strength * 1.6, rotationX: -dy * strength, y: -6, duration: 0.5, ease: "power2", transformPerspective: 900, transformOrigin: "center" });
    });
    container.addEventListener("pointerleave", () => gsap.to(img, { rotationY: 0, rotationX: 0, y: 0, duration: 0.9, ease: "elastic.out(1,0.5)" }));
  }
  attachTilt(heroShoe, heroShoeImg, 12);
  attachTilt(sneakerVizEl, sneakerShoeImg, 14);
  attachTilt($(".showcase__stage"), showcaseImgEl, 16);

  // in photo mode, clicking the hero/product shoe opens the showcase
  [heroShoe, sneakerVizEl].forEach(c => {
    if (!c) return;
    c.addEventListener("click", e => {
      if (e.target.closest("#openShowcase")) return;
      if (c.classList.contains("has-photo")) openShowcase();
    });
  });

  setColorwayMedia(currentCW);   // attempt to load the starting colorway's photo

  /* ================= THE CUSTOM LAB ================= */
  (function customLab() {
    const canvas = $("#labCanvas");
    if (!canvas || !window.GLMBShoe) return;
    const labInst = window.GLMBShoe.create(canvas, { colorway: "Meadow", autoSpeed: 1.1, zoom: true, custom: true, tryon: true, realShoe: true });

    const build = { base: "Meadow", laces: null, sole: null, size: "9" };
    const SHOE_PRICE = 8999;
    const PACK_ITEMS = { whey: 2499, pre: 1299, creatine: 899, bcaa: 1099 };

    // 1 · base colorways
    const baseWrap = $("#labBase");
    SNEAKER.colorways.forEach((name, i) => {
      const b = document.createElement("button");
      b.className = "lab__chip" + (i === 0 ? " active" : "");
      b.innerHTML = `<span class="dot" style="background:${SNEAKER.swatches[name]}"></span>${name}`;
      b.addEventListener("click", () => {
        build.base = name;
        $$(".lab__chip", baseWrap).forEach(c => c.classList.remove("active"));
        b.classList.add("active");
        labInst.setColorway(window.GLMBShoe.COLORWAYS[name]);
        // re-apply part overrides on top of the new base
        if (build.laces) labInst.setPart("laces", build.laces.hex);
        if (build.sole) labInst.setPart("sole", build.sole.hex);
      });
      baseWrap.appendChild(b);
    });

    // 2 · laces / 3 · sole options
    const LACE_OPTS = [
      { name: "Classic", hex: null }, { name: "MB Orange", hex: "#c8622f" },
      { name: "Forest", hex: "#3f7a43" }, { name: "Burgundy", hex: "#6d1f35" }, { name: "Ivory", hex: "#f2ede1" }
    ];
    const SOLE_OPTS = [
      { name: "Stock", hex: null }, { name: "Gum", hex: "#c9a36a" },
      { name: "Blackout", hex: "#141414" }, { name: "MB Orange", hex: "#c8622f" }
    ];
    function chipRow(wrap, opts, key) {
      opts.forEach((o, i) => {
        const b = document.createElement("button");
        b.className = "lab__chip" + (i === 0 ? " active" : "");
        b.innerHTML = (o.hex ? `<span class="dot" style="background:${o.hex}"></span>` : "") + o.name;
        b.addEventListener("click", () => {
          build[key] = o.hex ? o : null;
          $$(".lab__chip", wrap).forEach(c => c.classList.remove("active"));
          b.classList.add("active");
          if (o.hex) labInst.setPart(key, o.hex);
          else {  // back to the base colorway's stock part
            labInst.setColorway(window.GLMBShoe.COLORWAYS[build.base]);
            if (key !== "laces" && build.laces) labInst.setPart("laces", build.laces.hex);
            if (key !== "sole" && build.sole) labInst.setPart("sole", build.sole.hex);
          }
        });
        wrap.appendChild(b);
      });
    }
    chipRow($("#labLaces"), LACE_OPTS, "laces");
    chipRow($("#labSole"), SOLE_OPTS, "sole");

    // 4 · size
    const sizeWrap2 = $("#labSize");
    SNEAKER.sizes.forEach(sz => {
      const b = document.createElement("button");
      b.className = "lab__chip" + (sz === build.size ? " active" : "");
      b.textContent = sz;
      b.addEventListener("click", () => {
        build.size = sz;
        $$(".lab__chip", sizeWrap2).forEach(c => c.classList.remove("active"));
        b.classList.add("active");
      });
      sizeWrap2.appendChild(b);
    });

    // 5 · pack builder + price
    function packSelection() {
      const whey = $("#packWhey").value;
      return {
        whey,
        pre: $("#packPre").checked, creatine: $("#packCreatine").checked, bcaa: $("#packBcaa").checked,
        total: (whey ? PACK_ITEMS.whey : 0) + ($("#packPre").checked ? PACK_ITEMS.pre : 0) +
               ($("#packCreatine").checked ? PACK_ITEMS.creatine : 0) + ($("#packBcaa").checked ? PACK_ITEMS.bcaa : 0)
      };
    }
    function refreshLabTotal() {
      $("#labTotal").textContent = (SHOE_PRICE + packSelection().total).toLocaleString("en-IN");
    }
    ["packWhey", "packPre", "packCreatine", "packBcaa"].forEach(id => $("#" + id).addEventListener("change", refreshLabTotal));
    refreshLabTotal();

    // When the photoreal GLB shoe loads it has a single sculpted material, so per-part
    // (lace/sole) recolors aren't possible — swap to a richer whole-shoe tint palette
    // and hide the dead controls. If the GLB never loads (offline), the procedural
    // shoe stays and the full part controls remain.
    window.addEventListener("glmb:realshoe", e => {
      if (e.detail.inst !== labInst) return;
      const laceGroup = $("#labLaces").closest(".lab__group");
      const soleGroup = $("#labSole").closest(".lab__group");
      if (laceGroup) laceGroup.style.display = "none";
      if (soleGroup) soleGroup.style.display = "none";
      build.laces = null; build.sole = null;
      // extra tints on top of the 4 base colorways
      const EXTRA_TINTS = [
        { name: "MB Orange", hex: "#c8622f" }, { name: "Blackout", hex: "#26221c" },
        { name: "Gum", hex: "#c9a36a" }, { name: "Royal Berry", hex: "#6d1f35" }
      ];
      EXTRA_TINTS.forEach(o => {
        const b = document.createElement("button");
        b.className = "lab__chip";
        b.innerHTML = `<span class="dot" style="background:${o.hex}"></span>${o.name}`;
        b.addEventListener("click", () => {
          build.base = o.name;
          $$(".lab__chip", baseWrap).forEach(c => c.classList.remove("active"));
          b.classList.add("active");
          labInst.setPart("upper", o.hex);
        });
        baseWrap.appendChild(b);
      });
    });

    // try-on toggle
    $("#labModeShoe").addEventListener("click", () => {
      labInst.setTryon(false);
      $("#labModeShoe").classList.add("active"); $("#labModeTryon").classList.remove("active");
    });
    $("#labModeTryon").addEventListener("click", () => {
      labInst.setTryon(true);
      $("#labModeTryon").classList.add("active"); $("#labModeShoe").classList.remove("active");
    });

    // add the whole build to cart
    $("#labAdd").addEventListener("click", () => {
      const p = packSelection();
      const shoeMeta = `Custom · ${build.base}` +
        (build.laces ? ` · ${build.laces.name} laces` : "") +
        (build.sole ? ` · ${build.sole.name} sole` : "") + ` · UK ${build.size}`;
      addToCart({ id: "custom-shoe-" + Date.now(), name: "My GL×MB Custom Pair", price: SHOE_PRICE, meta: shoeMeta, emoji: "🎨" });
      if (p.total > 0) {
        const packMeta = [p.whey ? "Whey (" + p.whey + ")" : "", p.pre ? "Pre-Workout" : "", p.creatine ? "Creatine" : "", p.bcaa ? "BCAA" : ""].filter(Boolean).join(" + ");
        addToCart({ id: "custom-pack-" + Date.now(), name: "My MuscleBlaze Pack", price: p.total, meta: packMeta, emoji: "🥤" });
      }
      openCart();
    });
  })();

  /* ================= THE ARCADE ================= */
  function unlockCoupon(source) {
    const already = (localStorage.getItem("glmb_coupon") || "") === COUPON.code;
    localStorage.setItem("glmb_coupon", COUPON.code);
    const rw = $("#playReward"); if (rw) rw.hidden = false;
    renderCart();
    if (!already) toast("🎉 Code GLMB10 unlocked — 10% off at checkout!");
    if (window.gsap && !already) {
      gsap.fromTo("#playReward", { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)" });
    }
  }
  if ((localStorage.getItem("glmb_coupon") || "") === COUPON.code) { const rw = $("#playReward"); if (rw) rw.hidden = false; }
  const couponInp = $("#couponInput");
  if (couponInp) couponInp.addEventListener("input", renderCart);

  /* ---- Game 1: Flux Runner (jump the gym gear) ---- */
  (function fluxRunner() {
    const cv = $("#runnerCanvas"); if (!cv) return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height, GROUND = H - 34;
    const scoreEl = $("#runnerScore"), bestEl = $("#runnerBest"), msgEl = $("#runnerMsg"), startBtn = $("#runnerStart");
    let best = +(localStorage.getItem("glmb_runner_best") || 0);
    bestEl.textContent = best;
    let running = false, raf = 0;
    let shoe, obstacles, speed, score, tSpawn, won;

    function reset() {
      shoe = { x: 70, y: GROUND, vy: 0, size: 34 };
      obstacles = []; speed = 4.2; score = 0; tSpawn = 0; won = false;
      msgEl.textContent = "";
    }
    function jump() { if (running && shoe.y >= GROUND - 1) shoe.vy = -11.5; }
    function spawn() {
      const type = Math.random() < 0.5 ? "🏋️" : "🥤";
      obstacles.push({ x: W + 30, y: GROUND, size: type === "🏋️" ? 30 : 26, e: type });
    }
    function step() {
      // physics
      shoe.vy += 0.6; shoe.y = Math.min(GROUND, shoe.y + shoe.vy);
      speed += 0.0012; score += 0.18;
      if ((tSpawn -= 1) <= 0) { spawn(); tSpawn = 70 + Math.random() * 60 - Math.min(40, speed * 4); }
      obstacles.forEach(o => (o.x -= speed));
      obstacles = obstacles.filter(o => o.x > -40);
      // collision (forgiving boxes)
      for (const o of obstacles) {
        if (Math.abs(o.x - shoe.x) < (o.size + shoe.size) * 0.38 && GROUND - shoe.y < o.size * 0.9) return gameOver();
      }
      // draw
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(40,30,18,.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GROUND + 18); ctx.lineTo(W, GROUND + 18); ctx.stroke();
      // dashed track
      ctx.setLineDash([14, 18]); ctx.strokeStyle = "rgba(40,30,18,.15)";
      ctx.beginPath(); ctx.moveTo(-(score * 8 % 32), GROUND + 27); ctx.lineTo(W, GROUND + 27); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = "30px serif"; ctx.textBaseline = "bottom";
      ctx.save();
      const lean = Math.max(-0.3, Math.min(0.3, shoe.vy * 0.03));
      ctx.translate(shoe.x, shoe.y + 16); ctx.rotate(lean);
      ctx.fillText("👟", -16, 12); ctx.restore();
      obstacles.forEach(o => { ctx.font = o.size + "px serif"; ctx.fillText(o.e, o.x - o.size / 2, o.y + 16); });
      ctx.font = "700 15px 'Space Grotesk'"; ctx.fillStyle = "#6f6658";
      scoreEl.textContent = Math.floor(score);
      if (!won && score >= 300) { won = true; unlockCoupon("runner"); msgEl.textContent = "CODE UNLOCKED!"; }
      raf = requestAnimationFrame(step);
    }
    function gameOver() {
      running = false; cancelAnimationFrame(raf);
      const s = Math.floor(score);
      if (s > best) { best = s; localStorage.setItem("glmb_runner_best", best); bestEl.textContent = best; }
      msgEl.textContent = won ? "CODE UNLOCKED!" : "Wiped out at " + s;
      startBtn.style.display = ""; startBtn.textContent = "↻ Run Again";
      ctx.fillStyle = "rgba(20,17,12,.55)"; ctx.fillRect(0, 0, W, H);
    }
    function start() {
      reset(); running = true; startBtn.style.display = "none";
      cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
    }
    startBtn.addEventListener("click", start);
    cv.addEventListener("pointerdown", jump);
    window.addEventListener("keydown", e => {
      if (e.code === "Space" && running) { e.preventDefault(); jump(); }
    });
    // idle art
    ctx.font = "30px serif"; ctx.fillText("👟", 54, GROUND + 12);
    ctx.strokeStyle = "rgba(40,30,18,.35)"; ctx.beginPath(); ctx.moveTo(0, GROUND + 18); ctx.lineTo(W, GROUND + 18); ctx.stroke();
  })();

  /* ---- Game 2: Perfect Rep (stop the bar in the zone) ---- */
  (function perfectRep() {
    const track = $("#repTrack"); if (!track) return;
    const zone = $("#repZone"), marker = $("#repMarker"), lockBtn = $("#repLock");
    const countEl = $("#repCount"), msgEl = $("#repMsg"), weightEl = $("#repWeight");
    let reps = 0, t = 0, speed = 1.6, zoneW = 24, zoneX = 38, dir = 1, pos = 0, raf = 0, running = false;

    function layout() {
      zone.style.left = zoneX + "%"; zone.style.width = zoneW + "%";
    }
    function loop() {
      pos += dir * speed; if (pos >= 100) { pos = 100; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; }
      marker.style.left = "calc(" + pos + "% - 5px)";
      raf = requestAnimationFrame(loop);
    }
    function newZone() {
      zoneW = Math.max(9, 24 - reps * 3);
      zoneX = 12 + Math.random() * (76 - zoneW);
      speed = 1.6 + reps * 0.45;
      layout();
    }
    function lock() {
      if (!running) { running = true; lockBtn.textContent = "LOCK IT!"; newZone(); cancelAnimationFrame(raf); loop(); return; }
      const inside = pos >= zoneX && pos <= zoneX + zoneW;
      if (inside) {
        reps++;
        countEl.textContent = reps;
        weightEl.textContent = 40 + reps * 20;
        msgEl.textContent = ["Clean!", "Solid rep!", "Strong!", "Beast mode!", "PR!!!"][Math.min(reps - 1, 4)];
        if (window.gsap) gsap.fromTo(track, { scale: 1.03 }, { scale: 1, duration: 0.3 });
        if (reps >= 5) {
          unlockCoupon("rep");
          msgEl.textContent = "CODE UNLOCKED!";
          running = false; reps = 0; lockBtn.textContent = "LIFT!";
          cancelAnimationFrame(raf);
          setTimeout(() => { countEl.textContent = 0; weightEl.textContent = 40; }, 1500);
          return;
        }
        newZone();
      } else {
        msgEl.textContent = "Missed — bar slipped! Back to 40kg.";
        reps = 0; countEl.textContent = 0; weightEl.textContent = 40;
        newZone();
        if (window.gsap) gsap.fromTo(track, { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.3)" });
      }
    }
    lockBtn.addEventListener("click", lock);
    layout();
  })();

  /* ================= Admin mode (owner only) ================= */
  const adminBar = $("#adminBar");
  function syncAdmin() {
    const on = location.hash === "#admin" || localStorage.getItem("glmb_admin") === "1";
    if (on) localStorage.setItem("glmb_admin", "1");
    if (adminBar) adminBar.hidden = !on;
    updateTally();
  }
  window.addEventListener("hashchange", syncAdmin);
  $("#adminHide") && $("#adminHide").addEventListener("click", () => {
    localStorage.removeItem("glmb_admin");
    if (location.hash === "#admin") history.replaceState(null, "", location.pathname);
    adminBar.hidden = true;
    toast("Admin panel hidden — reopen with #admin");
  });
  syncAdmin();

  /* ================= Cinematic lookbook scroll ================= */
  if (window.gsap && window.ScrollTrigger) {
    gsap.to("#lookImg", {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: "#look", start: "top bottom", end: "bottom top", scrub: true }
    });
    gsap.from("[data-look-line]", {
      y: 70, opacity: 0, stagger: 0.14, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: "#look", start: "top 55%" }
    });
  }

  /* ---------------- Preloader ---------------- */
  const pre = $("#preloader"), preBar = $("#preBar"), prePct = $("#prePct");
  let p = 0, preDone = false;
  const preInt = setInterval(() => {
    p = Math.min(96, p + Math.random() * 20);       // number is decorative; caps below 100
    preBar.style.width = p + "%";
    prePct.textContent = Math.round(p) + "%";
  }, 140);

  function finishPreloader() {
    if (preDone) return;
    preDone = true;
    clearInterval(preInt);
    preBar.style.width = "100%";
    prePct.textContent = "100%";
    pre.classList.add("done");           // reveal immediately — no timer dependency
    if (window.gsap) {
      gsap.set("[data-reveal]", { clearProps: "opacity,transform" });
      gsap.fromTo(".hero [data-reveal]", { opacity: 0, y: 30 },
        { opacity: 1, y: 0, stagger: 0.12, duration: 1, ease: "power3.out", delay: 0.1 });
    }
  }
  // Reveal on real page load; if load already happened, reveal now. Timer is only a last-resort backup.
  if (document.readyState === "complete") finishPreloader();
  else window.addEventListener("load", finishPreloader);
  setTimeout(finishPreloader, 2600);

  // init
  renderCart();
  updateTally();
})();
