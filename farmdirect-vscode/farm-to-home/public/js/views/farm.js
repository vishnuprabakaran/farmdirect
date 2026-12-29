import { apiRequest, escapeHtml, formatRupees } from '../api.js';
import { store } from '../state.js';

export async function renderFarmView(container, handlers) {
  const farmId = store.selectedFarmId;
  if (!farmId) {
    handlers.navigate('discover');
    return;
  }

  const { farm, products } = await apiRequest(
    `/api/farms/${farmId}?lat=${store.location.lat}&lng=${store.location.lng}`
  );
  const cartQtyMap = new Map(store.cart.items.map((i) => [i.productId, i.qty]));

  container.innerHTML = `
    <button class="back-link" id="back-to-farms" type="button">← Back to nearby farms</button>

    <section class="storefront-hero">
      <div class="storefront-grid">
        <div>
          <div class="farm-card-top" style="margin-bottom:12px">
            <div class="farm-avatar" style="background:${escapeHtml(farm.accentColor)}; width:64px; height:64px; font-size:2rem">${farm.avatarEmoji}</div>
            <div>
              <div class="farm-title-row">
                <h1 style="margin:0; font-family:var(--font-serif); font-size:1.6rem">${escapeHtml(farm.name)}</h1>
                ${farm.verified ? '<span class="verified-tag">✓ Verified Farm</span>' : ''}
              </div>
              <div class="farm-meta">
                Grown by <strong>${escapeHtml(farm.ownerName)}</strong> · 📍 ${farm.distanceKm} km away (${escapeHtml(farm.address)})
              </div>
            </div>
          </div>

          <p style="margin:0 0 12px; color:var(--text)">${escapeHtml(farm.story)}</p>

          <div class="tag-list">
            ${farm.practices.map((p) => `<span class="soft-tag">${escapeHtml(p)}</span>`).join('')}
          </div>
        </div>

        <div class="info-box">
          <div style="font-weight:700; margin-bottom:6px">🚚 Pickup &amp; Delivery Windows</div>
          <ul style="margin:0 0 12px; padding-left:18px; color:var(--muted)">
            ${farm.pickupSlots.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
          <div style="font-size:0.84rem; color:var(--muted); margin-bottom:12px">
            Home delivery within <strong>${farm.deliveryRadiusKm} km</strong> · Delivery fee <strong>${formatRupees(farm.deliveryFeePaise)}</strong> · Free Farm Pickup
          </div>
          <button class="btn btn-primary" id="storefront-chat-btn" type="button" style="width:100%">
            💬 Ask ${escapeHtml(farm.ownerName)} Directly
          </button>
        </div>
      </div>
    </section>

    <h2 style="font-family:var(--font-serif); margin:0 0 14px">Fresh Harvest Catalog (${products.length})</h2>

    <section class="products-grid">
      ${products
        .map((prod) => {
          const inCartQty =
            store.cart.farmId === farm.id ? cartQtyMap.get(prod.id) || 0 : 0;
          const outOfStock = prod.stockQty <= 0;

          return `
            <article class="product-card">
              <div class="product-top">
                <div class="product-emoji">${prod.emoji}</div>
                <span class="product-badge">${escapeHtml(prod.badge || prod.category)}</span>
              </div>
              <div>
                <h3 style="margin:0 0 4px; font-size:1.02rem">${escapeHtml(prod.name)}</h3>
                <div style="font-size:0.83rem; color:var(--muted)">${escapeHtml(prod.description)}</div>
              </div>
              <div style="font-size:0.78rem; color:var(--muted)">
                Harvested: <strong>${escapeHtml(prod.harvestDate)}</strong> · Stock: <strong>${prod.stockQty}</strong> left
              </div>
              <div class="product-price-row">
                <div>
                  <span class="price-strong">${formatRupees(prod.pricePaise)}</span>
                  <span style="font-size:0.8rem; color:var(--muted)"> / ${escapeHtml(prod.unit)}</span>
                </div>
                ${
                  outOfStock
                    ? `<span class="soft-tag">Sold Out</span>`
                    : inCartQty > 0
                    ? `<div class="qty-control">
                         <button class="prod-dec-btn" data-id="${prod.id}" type="button">−</button>
                         <span>${inCartQty}</span>
                         <button class="prod-inc-btn" data-id="${prod.id}" type="button">+</button>
                       </div>`
                    : `<button class="btn btn-primary btn-sm prod-add-btn" data-id="${prod.id}" type="button">Add to Basket</button>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </section>
  `;

  container.querySelector('#back-to-farms').addEventListener('click', () => {
    handlers.navigate('discover');
  });

  container.querySelector('#storefront-chat-btn').addEventListener('click', () => {
    handlers.startChatWithFarm(farm.id);
  });

  const prodMap = new Map(products.map((p) => [p.id, p]));
  container.querySelectorAll('.prod-add-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = prodMap.get(Number(btn.dataset.id));
      if (p && store.addToCart(farm, p)) {
        handlers.toast(`Added ${p.name} to basket`);
        renderFarmView(container, handlers);
      }
    });
  });

  container.querySelectorAll('.prod-inc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.updateCartQty(Number(btn.dataset.id), 1);
      renderFarmView(container, handlers);
    });
  });

  container.querySelectorAll('.prod-dec-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.updateCartQty(Number(btn.dataset.id), -1);
      renderFarmView(container, handlers);
    });
  });
}
