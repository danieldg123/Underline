(function(){
  "use strict";

  const DEFAULT_CURRENCY = {country:"PEN", rate:1, symbol:"S/.", flag:"https://flagcdn.com/w40/pe.png"};
  const STORAGE_KEYS = ["underline_moneda", "underline_currency"];

  function safeParse(value){
    try{ return JSON.parse(value); }catch(e){ return null; }
  }

  function getCurrency(){
    for(const key of STORAGE_KEYS){
      const saved = safeParse(localStorage.getItem(key));
      if(saved && saved.country && saved.rate && saved.symbol) return {
        country:saved.country,
        rate:Number(saved.rate) || 1,
        symbol:saved.symbol,
        flag:saved.flag || DEFAULT_CURRENCY.flag
      };
    }
    return {...DEFAULT_CURRENCY};
  }

  function saveCurrency(currency){
    STORAGE_KEYS.forEach(key => localStorage.setItem(key, JSON.stringify(currency)));
  }

  function formatCurrency(basePEN, currency){
    const value = Number(basePEN || 0) * Number(currency.rate || 1);
    if(currency.country === "PEN") return `${currency.symbol} ${value.toFixed(2)}`;
    return `${currency.symbol} ${value.toLocaleString("es-PE", {minimumFractionDigits:2, maximumFractionDigits:2})}`;
  }

  function numberFromText(text){
    const raw = String(text || "").replace(/[^0-9.,]/g, "").replace(/,/g, "");
    return Number(raw) || 0;
  }

  function syncCurrencyUI(currency){
    document.querySelectorAll(".ul-currency-toggle, .currency, #btnMoneda").forEach(btn => {
      if(!btn) return;
      btn.innerHTML = `<img class="ul-currency-flag" src="${currency.flag}" alt="${currency.country}"><span>${currency.country}</span><i class="fa-solid fa-chevron-down"></i>`;
    });
  }

  function updatePrices(currency){
    const priceSelectors = ".precio, .money, [data-pen], [data-base], #productoPrecio, .product-price, .recommend-price";
    document.querySelectorAll(priceSelectors).forEach(el => {
      if(!el) return;
      let base = el.dataset.pen || el.dataset.base;
      if(!base){
        if(!el.dataset.ulBasePen){ el.dataset.ulBasePen = String(numberFromText(el.textContent)); }
        base = el.dataset.ulBasePen;
      }
      if(!base || isNaN(Number(base))) return;
      if(!el.dataset.pen) el.dataset.pen = String(base);
      el.textContent = formatCurrency(Number(base), currency);
    });
  }

  function closeCurrencyMenus(except){
    document.querySelectorAll(".ul-currency-menu, .currency-menu, .ul-mobile-currency-menu").forEach(menu => {
      if(menu !== except) menu.classList.remove("active", "is-open");
    });
  }

  function currencyFromOption(option){
    return {
      country: option.dataset.country || "PEN",
      rate: Number(option.dataset.rate || 1),
      symbol: option.dataset.symbol || "S/.",
      flag: option.dataset.flag || option.querySelector("img")?.src || DEFAULT_CURRENCY.flag
    };
  }

  function applyCurrency(currency){
    saveCurrency(currency);
    syncCurrencyUI(currency);
    updatePrices(currency);
    document.dispatchEvent(new CustomEvent("underline:currency-updated", {detail:currency}));
  }

  function readCartCount(){
    try{
      const cart = JSON.parse(localStorage.getItem("carrito")) || [];
      if(!Array.isArray(cart)) return 0;
      return cart.reduce((total,item)=> total + Number(item.cantidad || item.qty || item.quantity || 1), 0);
    }catch(err){ return 0; }
  }

  function syncCartCount(){
    const count = readCartCount();
    document.querySelectorAll(".ul-mobile-cart-count").forEach(el => el.textContent = String(count));
    document.querySelectorAll("#contadorCarrito").forEach(el => el.textContent = String(count));
  }

  function openSearch(){
    const panel = document.getElementById("buscadorPanel");
    if(panel){
      panel.classList.add("abierto");
      panel.style.right = "0";
      document.body.classList.add("buscador-abierto");
      const input = panel.querySelector("input, input[type='search']");
      if(input) setTimeout(()=>input.focus(), 120);
      return;
    }
    window.location.href = "todos-los-productos.html";
  }

  function createFloatingCurrency(header){
    if(document.querySelector(".ul-floating-currency")) return;
    const sourceMenu = header.querySelector(".ul-desktop-icons .ul-currency-menu, .ul-desktop-icons .currency-menu, .currency-menu");
    if(!sourceMenu) return;
    const wrap = document.createElement("div");
    wrap.className = "ul-floating-currency ul-currency-box";
    wrap.setAttribute("aria-label", "Cambio de moneda flotante");
    wrap.innerHTML = `
      <button class="ul-currency-toggle" type="button" aria-label="Cambiar moneda">
        <img class="ul-currency-flag" alt="PEN" src="https://flagcdn.com/w40/pe.png"/>
        <span>PEN</span>
        <i class="fa-solid fa-chevron-down"></i>
      </button>
      ${sourceMenu.cloneNode(true).outerHTML}
    `;
    const menu = wrap.querySelector(".currency-menu, .ul-currency-menu, .ul-mobile-currency-menu");
    if(menu){
      menu.classList.add("ul-currency-menu");
      menu.classList.remove("ul-mobile-currency-menu");
      menu.removeAttribute("id");
    }
    document.body.appendChild(wrap);
  }

  function isCurrencyArea(node){
    return !!(node && node.closest && node.closest(".underline-adaptive-header, .ul-floating-currency"));
  }

  function initMobileNav(header){
    const panel = header.querySelector(".ul-mobile-panel");
    const openBtn = header.querySelector(".ul-mobile-menu-btn");
    const closeBtn = header.querySelector(".ul-mobile-close");

    function openMenu(){
      if(!panel) return;
      panel.classList.add("is-open");
      panel.setAttribute("aria-hidden", "false");
      document.body.classList.add("ul-mobile-nav-open");
      if(openBtn) openBtn.setAttribute("aria-expanded", "true");
    }

    function closeMenu(){
      if(!panel) return;
      panel.classList.remove("is-open");
      panel.setAttribute("aria-hidden", "true");
      document.body.classList.remove("ul-mobile-nav-open");
      if(openBtn) openBtn.setAttribute("aria-expanded", "false");
      closeCurrencyMenus();
    }

    if(openBtn) openBtn.addEventListener("click", openMenu);
    if(closeBtn) closeBtn.addEventListener("click", closeMenu);

    header.querySelectorAll(".ul-mobile-menu a, .ul-mobile-login, .panel-brand, .ul-mobile-cart").forEach(link => {
      link.addEventListener("click", closeMenu);
    });

    header.querySelectorAll(".ul-mobile-search").forEach(btn => {
      btn.addEventListener("click", function(e){
        e.preventDefault();
        closeMenu();
        openSearch();
      });
    });

    document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeMenu(); });
  }

  function initCurrencyCapture(){
    if(document.documentElement.dataset.ulCurrencyCapture === "1") return;
    document.documentElement.dataset.ulCurrencyCapture = "1";

    document.addEventListener("click", function(e){
      const option = e.target.closest(".ul-currency-menu a, .currency-menu a, .ul-mobile-currency-menu a");
      if(option && isCurrencyArea(option)){
        e.preventDefault();
        e.stopPropagation();
        if(e.stopImmediatePropagation) e.stopImmediatePropagation();
        const currency = currencyFromOption(option);
        applyCurrency(currency);
        closeCurrencyMenus();
        return;
      }

      const btn = e.target.closest(".ul-currency-toggle, #btnMoneda, .currency");
      if(btn && isCurrencyArea(btn)){
        e.preventDefault();
        e.stopPropagation();
        if(e.stopImmediatePropagation) e.stopImmediatePropagation();
        const box = btn.closest(".ul-currency-box, .currency-box, .ul-mobile-currency-box");
        const menu = box ? box.querySelector(".ul-currency-menu, .currency-menu, .ul-mobile-currency-menu") : null;
        if(!menu) return;
        const willOpen = !(menu.classList.contains("active") || menu.classList.contains("is-open"));
        closeCurrencyMenus(menu);
        menu.classList.toggle("active", willOpen);
        menu.classList.toggle("is-open", willOpen);
      }
    }, true);

    document.addEventListener("click", function(e){
      if(!e.target.closest(".ul-currency-box, .currency-box, .ul-mobile-currency-box, .ul-floating-currency")) closeCurrencyMenus();
    });
  }

  function init(){
    const header = document.querySelector(".underline-adaptive-header");
    if(!header) return;
    document.body.classList.add("ul-has-adaptive-header");
    initMobileNav(header);
    createFloatingCurrency(header);
    initCurrencyCapture();
    applyCurrency(getCurrency());
    syncCartCount();
    document.addEventListener("underline:cart-updated", syncCartCount);
    window.addEventListener("storage", function(){ applyCurrency(getCurrency()); syncCartCount(); });
    setInterval(syncCartCount, 1200);
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
