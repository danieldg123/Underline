"use strict";

const FAVORITES_KEYS = ["underline_favoritos", "favoritos"];
const CART_KEYS = ["carrito", "underline_carrito"];


function readFirstArray(keys) {
  for (const key of keys) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(value)) return value;
    } catch (error) {
      console.warn(`No se pudo leer ${key}`, error);
    }
  }
  return [];
}

let favorites = readFirstArray(FAVORITES_KEYS);

const content = document.getElementById("favoritesContent");
const empty = document.getElementById("favoritesEmpty");
const toolbar = document.getElementById("favoritesToolbar");
const grid = document.getElementById("favoritesGrid");
const toast = document.getElementById("favoritesToast");

function normalize(product) {
  return {
    id: product.id || product.productoId || slug(product.nombre || product.name || "producto"),
    nombre: product.nombre || product.name || "Producto UNDERLINE",
    precio: Number(product.precio ?? product.price ?? 0),
    imagen: product.imagen || product.image || product.img || "images/polo_negro_urban.png",
    href: product.href || `producto.html?id=${product.id || ""}`
  };
}

function slug(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function saveFavorites() {
  localStorage.setItem("underline_favoritos", JSON.stringify(favorites));
  localStorage.setItem("favoritos", JSON.stringify(favorites));
}

function readCart() {
  return readFirstArray(CART_KEYS);
}

function soles(value) {
  return `S/. ${Number(value || 0).toFixed(2)}`;
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);

  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 1800);
}

function favoriteCard(product) {
  return `
    <article class="favorite-card" data-id="${escapeHTML(product.id)}">
      <div class="product-visual">
        <a href="${escapeHTML(product.href)}">
          <img
            src="${escapeHTML(product.imagen)}"
            alt="${escapeHTML(product.nombre)}"
            loading="lazy"
          >
        </a>

        <button
          class="remove-favorite"
          type="button"
          aria-label="Quitar de favoritos"
        >
          <i class="fa-solid fa-heart"></i>
        </button>
      </div>

      <div class="favorite-card-body">
        <h3>${escapeHTML(product.nombre)}</h3>
        <p class="card-price">${soles(product.precio)}</p>

        <div class="card-actions">
          <a class="view-product-btn" href="${escapeHTML(product.href)}">
            VER PRODUCTO
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderFavorites() {
  const list = favorites.map(normalize);
  const hasFavorites = list.length > 0;

  content.classList.toggle("is-hidden", !hasFavorites);
  toolbar.classList.toggle("is-hidden", !hasFavorites);
  empty.classList.toggle("is-hidden", hasFavorites);

  document.getElementById("favoritesCount").textContent = list.length;

  grid.innerHTML = list.map(favoriteCard).join("");

  document.querySelectorAll(".favorite-card").forEach(card => {
    const id = card.dataset.id;
    const removeButton = card.querySelector(".remove-favorite");

    removeButton.addEventListener("click", () => {
      favorites = favorites.filter(
        item => normalize(item).id !== id
      );

      saveFavorites();
      renderFavorites();
      showToast("Producto eliminado de favoritos");
    });
  });
}

function updateCartCounter() {
  const total = readCart().reduce((sum, item) => {
    return sum + Number(item.cantidad || item.quantity || 1);
  }, 0);

  document.getElementById("contadorCarrito").textContent = String(total);
}

document.getElementById("clearFavorites").addEventListener("click", () => {
  if (!favorites.length) return;

  const confirmed = confirm("¿Seguro que deseas vaciar tus favoritos?");
  if (!confirmed) return;

  favorites = [];
  saveFavorites();
  renderFavorites();
  showToast("Favoritos eliminados");
});

document.getElementById("favMenuButton").addEventListener("click", () => {
  document.getElementById("favNav").classList.toggle("open");
});

document.querySelectorAll(".fav-dropdown > button").forEach(button => {
  button.addEventListener("click", () => {
    if (window.innerWidth <= 820) {
      button.parentElement.classList.toggle("open");
    }
  });
});

updateCartCounter();
renderFavorites();
