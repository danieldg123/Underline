
(() => {
  "use strict";

  const productId =
    new URLSearchParams(window.location.search).get("id") ||
    "baggy-denim-01";

  const titleElement = document.getElementById("productoNombre");
  const sizesBox = document.getElementById("tallasBox");

  if (!titleElement || !sizesBox) return;

  const storageKey = `underline_reviews_${productId}`;

  const seededReviews = [
    {
      id: "review-carlos",
      name: "Carlos",
      rating: 5,
      comment: "Buen acabado, la tela se siente firme y la prenda llegó tal como se muestra en las fotos.",
      date: "2026-06-09T15:30:00.000Z"
    },
    {
      id: "review-ariana",
      name: "Ariana",
      rating: 5,
      comment: "Buena prenda y buen diseño. El corte se siente cómodo y combina muy bien.",
      date: "2026-06-07T11:10:00.000Z"
    }
  ];

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function showToast(message) {
    let toast = document.querySelector(".ur-review-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.className = "ur-review-toast";
      toast.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:28px",
        "z-index:3000000",
        "padding:14px 22px",
        "background:#050505",
        "color:#fff",
        "font:800 10px Inter,Arial,sans-serif",
        "letter-spacing:1.5px",
        "transform:translate(-50%,20px)",
        "opacity:0",
        "visibility:hidden",
        "transition:.24s ease"
      ].join(";");

      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.opacity = "1";
    toast.style.visibility = "visible";
    toast.style.transform = "translate(-50%,0)";

    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.visibility = "hidden";
      toast.style.transform = "translate(-50%,20px)";
    }, 1900);
  }

  function hashText(value) {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }

    return hash;
  }

  function createStableStock(sizeButtons) {
    const total = sizeButtons.length;

    let pattern;

    if (total >= 4) {
      pattern = [7, 2, 0, 5];
    } else if (total === 3) {
      pattern = [5, 1, 0];
    } else if (total === 2) {
      pattern = [4, 1];
    } else {
      pattern = [6];
    }

    const shift = hashText(productId) % pattern.length;

    return sizeButtons.map((button, index) => {
      const stock = pattern[(index + shift) % pattern.length];

      return {
        button,
        size: button.dataset.size || button.textContent.trim(),
        stock
      };
    });
  }

  function enhanceSizes() {
    const buttons = [...sizesBox.querySelectorAll(".size-btn")];

    if (!buttons.length) return;

    // Estilo tipo píldora para todas las tallas, con agotadas limpias.
    // No se muestran textos debajo: agotada = gris + línea diagonal + no seleccionable.
    sizesBox.querySelectorAll(".ur-stock-legend").forEach(el => el.remove());
    sizesBox.classList.add("ur-pill-sizes");

    const stockData = createStableStock(buttons);

    stockData.forEach(({ button, size, stock }) => {
      const isSoldOut = stock <= 0;
      const isLowStock = stock > 0 && stock <= 2;

      button.classList.remove(
        "ur-stock-available",
        "ur-stock-low",
        "ur-stock-sold",
        "active"
      );

      button.classList.add(
        isSoldOut ? "ur-stock-sold" : isLowStock ? "ur-stock-low" : "ur-stock-available"
      );

      button.disabled = isSoldOut;
      button.setAttribute("aria-disabled", isSoldOut ? "true" : "false");
      button.title = isSoldOut
        ? `Talla ${size} agotada`
        : isLowStock
          ? `Últimas unidades en talla ${size}`
          : `Seleccionar talla ${size}`;
      button.dataset.size = size;
      button.dataset.stock = String(stock);
      button.innerHTML = `<span class="ur-size-value">${escapeHTML(size)}</span>`;
    });
  }

  function readReviews() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));

      if (Array.isArray(stored)) {
        return stored;
      }
    } catch (error) {
      console.warn("No se pudieron leer las reseñas.", error);
    }

    localStorage.setItem(storageKey, JSON.stringify(seededReviews));
    return [...seededReviews];
  }

  function saveReviews(reviews) {
    localStorage.setItem(storageKey, JSON.stringify(reviews));
  }

  function averageRating(reviews) {
    if (!reviews.length) return 0;

    const sum = reviews.reduce(
      (total, review) => total + Number(review.rating || 0),
      0
    );

    return sum / reviews.length;
  }

  function starsHTML(rating, maximum = 5) {
    const rounded = Math.round(Number(rating || 0));

    return Array.from(
      { length: maximum },
      (_, index) => `<span aria-hidden="true">${index < rounded ? "★" : "☆"}</span>`
    ).join("");
  }

  function formatDate(value) {
    const date = new Date(value);

    return date.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function insertRatingSummary() {
    if (document.querySelector(".ur-product-rating-row")) return;

    const reviews = readReviews();
    const average = averageRating(reviews);

    const row = document.createElement("div");
    row.className = "ur-product-rating-row";
    row.innerHTML = `
      <div class="ur-product-rating">
        <span class="ur-rating-stars">${starsHTML(average)}</span>
        <strong class="ur-rating-number">${average.toFixed(1)}</strong>
        <button class="ur-rating-link" type="button">
          ${reviews.length} ${reviews.length === 1 ? "reseña" : "reseñas"}
        </button>
      </div>

      <button class="ur-share-product" type="button">
        <i class="fa-solid fa-arrow-up-from-bracket"></i>
        <span>Compartir</span>
      </button>
    `;

    titleElement.insertAdjacentElement("afterend", row);

    row.querySelector(".ur-rating-link").addEventListener("click", () => {
      document
        .getElementById("customerReviews")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    row.querySelector(".ur-share-product").addEventListener("click", async () => {
      const shareData = {
        title: document.title,
        text: `Mira ${titleElement.textContent.trim()} de UNDERLINE`,
        url: window.location.href
      };

      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
          showToast("Enlace copiado");
        } else {
          showToast("Copia el enlace desde tu navegador");
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          showToast("No se pudo compartir");
        }
      }
    });
  }

  function reviewSectionHTML() {
    return `
      <section class="ur-reviews-section" id="customerReviews">
        <div class="ur-reviews-head">
          <div>
            <h2>Comentarios de los clientes</h2>
            <p>Opiniones de clientes sobre esta prenda.</p>
          </div>

          <div class="ur-review-actions">
            <button class="ur-review-write" id="urWriteReview" type="button">
              ESCRIBIR UN COMENTARIO
            </button>

            <select class="ur-review-sort" id="urReviewSort" aria-label="Ordenar reseñas">
              <option value="featured">Destacados</option>
              <option value="newest">El más nuevo</option>
              <option value="highest">Calificaciones más altas</option>
              <option value="lowest">Calificaciones más bajas</option>
            </select>
          </div>
        </div>

        <div class="ur-reviews-summary">
          <div class="ur-score-main">
            <div class="ur-score-number" id="urScoreNumber">0.0</div>
            <div class="ur-rating-stars" id="urScoreStars"></div>
            <div class="ur-score-count" id="urScoreCount">0 reseñas</div>
          </div>

          <div class="ur-score-bars" id="urScoreBars"></div>

          <p class="ur-summary-note">
            Los comentarios ayudan a otras personas a elegir la talla y
            conocer mejor el acabado real de cada prenda UNDERLINE.
          </p>
        </div>

        <div class="ur-reviews-list" id="urReviewsList"></div>
      </section>
    `;
  }

  function googleSectionHTML() {
    return `
      <section class="ur-google-section" aria-label="Reseñas destacadas de Google">
        <article class="ur-google-summary">
          <div class="ur-google-summary-head">
            <div class="ur-google-logo">UNDER<br>LINE</div>

            <div>
              <h3 class="ur-google-title">UNDERLINE</h3>

              <div class="ur-google-rating-line">
                <strong>4.8</strong>
                <span class="ur-rating-stars">${starsHTML(5)}</span>
              </div>

              <div>
                138 reseñas en
                <strong class="ur-google-word">
                  <span>G</span><span>o</span><span>o</span><span>g</span><span>l</span><span>e</span>
                </strong>
              </div>
            </div>
          </div>

          <button class="ur-google-button" id="urGoogleReviewButton" type="button">
            Dejar un comentario
          </button>
        </article>

        <article class="ur-google-card">
          <div class="ur-google-reviewer">
            <div class="ur-google-avatar">L</div>

            <div>
              <h4>Luis A. Sánchez</h4>
              <time>el año pasado</time>
            </div>
          </div>

          <div class="ur-rating-stars">${starsHTML(5)}</div>

          <p>
            Hace más de un año que sigo esta marca y me fascinan sus diseños,
            materiales, rapidez y buen trato. Las colecciones mantienen una
            identidad propia y se sienten muy genuinas.
          </p>

          <span class="ur-google-more">Mostrar más</span>
        </article>
      </section>
    `;
  }

  function modalHTML() {
    return `
      <div class="ur-review-modal-backdrop" id="urReviewModal">
        <div class="ur-review-modal" role="dialog" aria-modal="true" aria-labelledby="urReviewModalTitle">
          <div class="ur-review-modal-head">
            <h3 id="urReviewModalTitle">Escribe un comentario</h3>
            <button class="ur-review-close" type="button" aria-label="Cerrar">×</button>
          </div>

          <form class="ur-review-form" id="urReviewForm">
            <label>
              TU NOMBRE
              <input name="name" type="text" maxlength="40" required placeholder="Nombre">
            </label>

            <div>
              <span style="display:block;margin-bottom:8px;font-size:11px;font-weight:800;letter-spacing:1px">
                CALIFICACIÓN
              </span>

              <div class="ur-star-input" aria-label="Seleccionar calificación">
                <input id="urStar5" name="rating" type="radio" value="5" required>
                <label for="urStar5">★</label>

                <input id="urStar4" name="rating" type="radio" value="4">
                <label for="urStar4">★</label>

                <input id="urStar3" name="rating" type="radio" value="3">
                <label for="urStar3">★</label>

                <input id="urStar2" name="rating" type="radio" value="2">
                <label for="urStar2">★</label>

                <input id="urStar1" name="rating" type="radio" value="1">
                <label for="urStar1">★</label>
              </div>
            </div>

            <label>
              COMENTARIO
              <textarea
                name="comment"
                maxlength="500"
                required
                placeholder="Cuéntanos qué te pareció la prenda"
              ></textarea>
            </label>

            <button class="ur-review-submit" type="submit">
              PUBLICAR COMENTARIO
            </button>
          </form>
        </div>
      </div>
    `;
  }

  function insertReviewSections() {
    if (document.getElementById("customerReviews")) return;

    const relatedGrid = document.querySelector("[data-recommend-under]");
    const relatedSection = relatedGrid?.closest("section");
    const footer = document.querySelector("footer");
    const anchor = relatedSection || footer;

    if (!anchor) return;

    anchor.insertAdjacentHTML("beforebegin", reviewSectionHTML());
    anchor.insertAdjacentHTML("beforebegin", googleSectionHTML());
    document.body.insertAdjacentHTML("beforeend", modalHTML());
  }

  function sortedReviews(reviews, mode) {
    const copy = [...reviews];

    if (mode === "newest") {
      return copy.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    if (mode === "highest") {
      return copy.sort((a, b) => Number(b.rating) - Number(a.rating));
    }

    if (mode === "lowest") {
      return copy.sort((a, b) => Number(a.rating) - Number(b.rating));
    }

    return copy.sort((a, b) => {
      const ratingDifference = Number(b.rating) - Number(a.rating);

      if (ratingDifference !== 0) return ratingDifference;

      return new Date(b.date) - new Date(a.date);
    });
  }

  function renderReviews() {
    const reviews = readReviews();
    const sortMode =
      document.getElementById("urReviewSort")?.value || "featured";
    const sorted = sortedReviews(reviews, sortMode);
    const average = averageRating(reviews);

    const scoreNumber = document.getElementById("urScoreNumber");
    const scoreStars = document.getElementById("urScoreStars");
    const scoreCount = document.getElementById("urScoreCount");
    const scoreBars = document.getElementById("urScoreBars");
    const reviewsList = document.getElementById("urReviewsList");

    if (!scoreNumber || !reviewsList) return;

    scoreNumber.textContent = average.toFixed(1);
    scoreStars.innerHTML = starsHTML(average);
    scoreCount.textContent =
      `${reviews.length} ${reviews.length === 1 ? "reseña" : "reseñas"}`;

    scoreBars.innerHTML = [5, 4, 3, 2, 1]
      .map(star => {
        const count = reviews.filter(
          review => Number(review.rating) === star
        ).length;

        const percentage =
          reviews.length > 0 ? (count / reviews.length) * 100 : 0;

        return `
          <div class="ur-score-bar-row">
            <span>${star} estrella</span>
            <div class="ur-score-track">
              <span style="width:${percentage}%"></span>
            </div>
            <span>${count}</span>
          </div>
        `;
      })
      .join("");

    if (!sorted.length) {
      reviewsList.innerHTML = `
        <div class="ur-review-empty">
          Todavía no hay comentarios. Sé la primera persona en opinar.
        </div>
      `;
    } else {
      reviewsList.innerHTML = sorted
        .map(review => `
          <article class="ur-review-card">
            <div class="ur-review-card-top">
              <div>
                <div class="ur-rating-stars">
                  ${starsHTML(review.rating)}
                </div>

                <h3 class="ur-review-card-name">
                  ${escapeHTML(review.name)}
                </h3>
              </div>

              <time class="ur-review-card-date">
                ${formatDate(review.date)}
              </time>
            </div>

            <p class="ur-review-card-text">
              ${escapeHTML(review.comment)}
            </p>
          </article>
        `)
        .join("");
    }

    const topRating = document.querySelector(".ur-product-rating-row");

    if (topRating) {
      topRating.querySelector(".ur-rating-stars").innerHTML =
        starsHTML(average);

      topRating.querySelector(".ur-rating-number").textContent =
        average.toFixed(1);

      topRating.querySelector(".ur-rating-link").textContent =
        `${reviews.length} ${reviews.length === 1 ? "reseña" : "reseñas"}`;
    }
  }

  function bindReviewEvents() {
    const modal = document.getElementById("urReviewModal");
    const form = document.getElementById("urReviewForm");
    const openButton = document.getElementById("urWriteReview");
    const googleButton = document.getElementById("urGoogleReviewButton");
    const sort = document.getElementById("urReviewSort");

    if (!modal || !form) return;

    const open = () => {
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
      form.querySelector("input[name='name']")?.focus();
    };

    const close = () => {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    };

    openButton?.addEventListener("click", open);

    googleButton?.addEventListener("click", () => {
      showToast(
        "Conecta aquí el enlace de Google Business de UNDERLINE"
      );
      open();
    });

    modal
      .querySelector(".ur-review-close")
      ?.addEventListener("click", close);

    modal.addEventListener("click", event => {
      if (event.target === modal) close();
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") close();
    });

    sort?.addEventListener("change", renderReviews);

    form.addEventListener("submit", event => {
      event.preventDefault();

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const comment = String(data.get("comment") || "").trim();
      const rating = Number(data.get("rating"));

      if (!name || !comment || rating < 1 || rating > 5) {
        showToast("Completa todos los datos");
        return;
      }

      const reviews = readReviews();

      reviews.unshift({
        id: `review-${Date.now()}`,
        name,
        comment,
        rating,
        date: new Date().toISOString()
      });

      saveReviews(reviews);
      form.reset();
      close();
      renderReviews();
      showToast("Comentario publicado");
    });
  }

  enhanceSizes();
  insertReviewSections();
  insertRatingSummary();
  renderReviews();
  bindReviewEvents();
})();
