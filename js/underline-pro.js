
(() => {
  "use strict";

  const STORAGE = {
    favorites: "underline_favoritos",
    cart: "carrito",
    checkout: "checkout"
  };

  const safeParse = (key, fallback = []) => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };

  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  function toast(message) {
    let node = document.querySelector(".u-toast");
    if (!node) {
      node = document.createElement("div");
      node.className = "u-toast";
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(node._timer);
    node._timer = setTimeout(() => node.classList.remove("show"), 1800);
  }

  function normalizePrice(text = "") {
    const match = text.replace(",", ".").match(/(\d+(?:\.\d+)?)/g);
    return match ? Number(match.join("").replace(/\.(?=.*\.)/g, "")) : 0;
  }

  function extractProductFromCard(card) {
    const link = card.querySelector('a[href*="producto.html?id="]');
    const img = card.querySelector("img");
    const name = card.querySelector("h3")?.textContent?.trim() || img?.alt || "Producto UNDERLINE";
    const priceNode = card.querySelector(".precio, [data-base], [data-pen]");
    const price = Number(priceNode?.dataset?.base || priceNode?.dataset?.pen || normalizePrice(priceNode?.textContent || ""));
    const href = link?.getAttribute("href") || "#";
    const id = new URL(href, location.href).searchParams.get("id") || name.toLowerCase().replace(/\s+/g, "-");
    return { id, nombre: name, precio: price, imagen: img?.getAttribute("src") || "", href };
  }

  function getCards() {
    return [...document.querySelectorAll(".card")].filter(card => card.querySelector(".product-img img"));
  }

  function addFavoriteButtons() {
    const favorites = safeParse(STORAGE.favorites);
    getCards().forEach(card => {
      const wrapper = card.querySelector(".product-img");
      if (!wrapper || wrapper.querySelector(".u-pro-heart")) return;
      wrapper.style.position = "relative";
      const product = extractProductFromCard(card);
      const btn = document.createElement("button");
      btn.className = "u-pro-heart";
      btn.type = "button";
      btn.setAttribute("aria-label", "Agregar a favoritos");
      btn.innerHTML = '<i class="fa-regular fa-heart"></i>';
      if (favorites.some(item => item.id === product.id)) {
        btn.classList.add("active");
        btn.innerHTML = '<i class="fa-solid fa-heart"></i>';
      }
      btn.addEventListener("click", e => {
        e.preventDefault();
        e.stopPropagation();
        let list = safeParse(STORAGE.favorites);
        const exists = list.some(item => item.id === product.id);
        list = exists ? list.filter(item => item.id !== product.id) : [product, ...list].slice(0, 60);
        save(STORAGE.favorites, list);
        btn.classList.toggle("active", !exists);
        btn.innerHTML = exists ? '<i class="fa-regular fa-heart"></i>' : '<i class="fa-solid fa-heart"></i>';
        toast(exists ? "Eliminado de favoritos" : "Guardado en favoritos");
      });
      wrapper.appendChild(btn);
    });
  }

  let currentQuickProduct = null;
  let selectedQuickSize = "";

  function ensureQuickModal() {
    if (document.querySelector("#uQuickModal")) return;
    const modal = document.createElement("div");
    modal.id = "uQuickModal";
    modal.className = "u-pro-modal";
    modal.innerHTML = `
      <div class="u-pro-modal-card">
        <button class="u-pro-modal-close" type="button" aria-label="Cerrar">×</button>
        <img id="uQuickImage" alt="">
        <div class="u-pro-modal-info">
          <p style="letter-spacing:4px;font-size:11px;color:#777">UNDERLINE®</p>
          <h2 id="uQuickName" style="font-size:34px;text-transform:uppercase"></h2>
          <p id="uQuickPrice" style="font-size:22px"></p>
          <p style="color:#666;line-height:1.7">Selecciona una talla para agregar esta prenda al carrito.</p>
          <div class="u-pro-size-row">
            <button type="button">S</button><button type="button">M</button>
            <button type="button">L</button><button type="button">XL</button>
          </div>
          <button id="uQuickAdd" style="width:100%;height:58px;background:#000;color:#fff;border:0;font-weight:900;letter-spacing:3px;cursor:pointer">AGREGAR AL CARRITO</button>
          <a id="uQuickDetail" style="margin-top:12px;width:100%;height:54px;border:1px solid #000;display:grid;place-items:center;font-weight:900;letter-spacing:2px">VER DETALLE</a>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector(".u-pro-modal-close").onclick = () => modal.classList.remove("open");
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
    modal.querySelectorAll(".u-pro-size-row button").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedQuickSize = btn.textContent;
        modal.querySelectorAll(".u-pro-size-row button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
    modal.querySelector("#uQuickAdd").addEventListener("click", () => {
      if (!selectedQuickSize) return toast("Selecciona una talla");
      const cart = safeParse(STORAGE.cart);
      const key = `${currentQuickProduct.id}-${selectedQuickSize}`;
      const found = cart.find(item => `${item.id}-${item.talla}` === key);
      if (found) found.cantidad = Number(found.cantidad || 1) + 1;
      else cart.push({...currentQuickProduct, talla:selectedQuickSize, cantidad:1});
      save(STORAGE.cart, cart);
      toast("Producto agregado");
      modal.classList.remove("open");
      document.dispatchEvent(new CustomEvent("underline:cart-updated"));
    });
  }

  function addQuickView() {
    ensureQuickModal();
    getCards().forEach(card => {
      const wrapper = card.querySelector(".product-img");
      if (!wrapper || wrapper.querySelector(".u-pro-quick")) return;
      const product = extractProductFromCard(card);
      const btn = document.createElement("button");
      btn.className = "u-pro-quick";
      btn.type = "button";
      btn.textContent = "Vista rápida";
      btn.addEventListener("click", e => {
        e.preventDefault();
        e.stopPropagation();
        currentQuickProduct = product;
        selectedQuickSize = "";
        const modal = document.querySelector("#uQuickModal");
        modal.querySelector("#uQuickImage").src = product.imagen;
        modal.querySelector("#uQuickImage").alt = product.nombre;
        modal.querySelector("#uQuickName").textContent = product.nombre;
        modal.querySelector("#uQuickPrice").textContent = `S/. ${product.precio.toFixed(2)}`;
        modal.querySelector("#uQuickDetail").href = product.href;
        modal.querySelectorAll(".u-pro-size-row button").forEach(b => b.classList.remove("active"));
        modal.classList.add("open");
      });
      wrapper.appendChild(btn);
    });
  }

  function addCatalogFilters() {
    // Filtros eliminados por solicitud: no se inserta ninguna barra de búsqueda/filtros.
    document.querySelectorAll(".u-pro-toolbar, .u-pro-empty").forEach(el => el.remove());
  }

  function productCardHTML(p) {
    return `<article class="u-pro-card">
      <a href="${p.href || `producto.html?id=${p.id}`}"><img src="${p.imagen}" alt="${p.nombre}" onerror="this.style.display='none'"></a>
      <h3>${p.nombre}</h3>
      <p>S/. ${Number(p.precio || 0).toFixed(2)}</p>
      <div class="u-pro-card-actions">
        <a href="${p.href || `producto.html?id=${p.id}`}">Ver</a>
        <button type="button" data-fav="${p.id}">Favorito</button>
      </div>
    </article>`;
  }


  function removeRecentSectionCompletely() {
    document.querySelectorAll("#uRecentSection").forEach(section => section.remove());
    try {
      localStorage.removeItem("underline_vistos");
    } catch (error) {
      console.warn("No se pudo limpiar el historial de vistos.", error);
    }
  }

  function enhanceProductPage() {
    if (!/producto\.html$/i.test(location.pathname.split("/").pop() || "")) return;
    const sizeBox = document.querySelector("#tallasBox");
    if (sizeBox && !sizeBox.dataset.stockReady) {
      sizeBox.dataset.stockReady = "1";
      // Sin badges de stock: las tallas ahora usan estilo simple tipo píldora.
      sizeBox.classList.add("ur-pill-sizes");
    }
    const info = document.querySelector(".product-info");

    if (info && !info.querySelector(".u-product-promises")) {
      const promises = document.createElement("div");
      promises.className = "u-product-promises";
      promises.innerHTML = `
        <div class="u-product-promise"><i class="fa-solid fa-truck-fast"></i><div><strong>Envíos Perú</strong><span>Despacho estimado de 24 a 72 horas hábiles.</span></div></div>
        <div class="u-product-promise"><i class="fa-solid fa-rotate-left"></i><div><strong>Cambios</strong><span>Cambio de talla sujeto a disponibilidad.</span></div></div>
        <div class="u-product-promise"><i class="fa-solid fa-shield-halved"></i><div><strong>Pago seguro</strong><span>Compra simulada con datos protegidos en el navegador.</span></div></div>
        <div class="u-product-promise"><i class="fa-solid fa-box-open"></i><div><strong>Stock limitado</strong><span>Las tallas agotadas aparecen bloqueadas.</span></div></div>
      `;
      const description = info.querySelector("#productoDescripcion") || info.querySelector(".descripcion-producto");
      if (description) description.insertAdjacentElement("afterend", promises);
      else info.appendChild(promises);

      const alert = document.createElement("div");
      alert.className = "u-product-alert-soft";
      alert.textContent = "Selecciona una talla disponible antes de agregar o comprar ahora.";
      const sizes = info.querySelector("#tallasBox");
      if (sizes) sizes.insertAdjacentElement("afterend", alert);
    }

    if (info && !info.querySelector(".u-product-favorite")) {
      const fav = document.createElement("button");
      fav.className = "u-product-favorite";
      fav.type = "button";
      fav.style.cssText = "width:100%;height:52px;border:1px solid #000;background:#fff;font-weight:900;letter-spacing:2px;margin-bottom:14px;cursor:pointer";
      fav.textContent = "♡ GUARDAR EN FAVORITOS";
      fav.addEventListener("click", () => {
        const id = new URLSearchParams(location.search).get("id");
        const product = {
          id,
          nombre:document.querySelector("#productoNombre")?.textContent?.trim(),
          precio:normalizePrice(document.querySelector("#productoPrecio")?.textContent || ""),
          imagen:document.querySelector("#productoImg1")?.getAttribute("src"),
          href:location.href.split("/").pop()
        };
        let list = safeParse(STORAGE.favorites);
        const exists = list.some(x => x.id === id);
        list = exists ? list.filter(x => x.id !== id) : [product, ...list];
        save(STORAGE.favorites, list);
        fav.textContent = exists ? "♡ GUARDAR EN FAVORITOS" : "♥ GUARDADO";
        toast(exists ? "Eliminado de favoritos" : "Guardado en favoritos");
      });
      const firstButton = info.querySelector(".btn-agregar-producto");
      if (firstButton) firstButton.before(fav); else info.appendChild(fav);
    }
  }

  /* UNDERLINE ASSISTANT eliminado definitivamente por solicitud. */

  function updateCartCount() {
    const count = safeParse(STORAGE.cart).reduce((n, x) => n + Number(x.cantidad || 1), 0);
    document.querySelectorAll("#contadorCarrito").forEach(el => el.textContent = count);
  }

  document.addEventListener("underline:cart-updated", updateCartCount);

  function init() {
    removeRecentSectionCompletely();
    addFavoriteButtons();
    addCatalogFilters(); // solo limpia filtros antiguos si existen
    enhanceProductPage();
    /* UNDERLINE ASSISTANT desactivado por solicitud */
    // injectChatbot();
    updateCartCount();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
