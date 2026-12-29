import { apiRequest, escapeHtml, formatRupees } from '../api.js';
import { t } from '../i18n.js';
import { store } from '../state.js';

function renderRadarSvg(farms, origin, radiusKm) {
  const width = 340;
  const height = 190;
  const cx = width / 2;
  const cy = height / 2;
  const maxSpanKm = radiusKm > 0 ? Math.max(radiusKm * 1.15, 12) : 36;
  const scale = 76 / maxSpanKm;

  const pins = farms
    .map((farm) => {
      const dLatKm = (farm.lat - origin.lat) * 111;
      const dLngKm =
        (farm.lng - origin.lng) * 111 * Math.cos((origin.lat * Math.PI) / 180);
      const px = Math.max(20, Math.min(width - 20, cx + dLngKm * scale));
      const py = Math.max(20, Math.min(height - 20, cy - dLatKm * scale));
      return `
        <g class="map-pin" data-farm-id="${farm.id}" style="cursor:pointer">
          <circle cx="${px}" cy="${py}" r="14" fill="${escapeHtml(farm.accentColor)}" stroke="#fff" stroke-width="2.5"/>
          <text x="${px}" y="${py + 5}" text-anchor="middle" font-size="13">${farm.avatarEmoji}</text>
          <title>${escapeHtml(farm.name)} (${farm.distanceKm} km)</title>
        </g>
      `;
    })
    .join('');

  return `
    <svg class="radar-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Nearby farms map">
      <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="#1F4D36" stroke-opacity="0.16" stroke-dasharray="4 4"/>
      <circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="#1F4D36" stroke-opacity="0.14"/>
      <circle cx="${cx}" cy="${cy}" r="7" fill="#D96B27" stroke="#fff" stroke-width="2.5"/>
      <text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="10" font-weight="700" fill="#1F4D36">You</text>
      ${pins}
    </svg>
  `;
}

export async function renderDiscoverView(container, handlers) {
  const params = new URLSearchParams({
    lat: String(store.location.lat),
    lng: String(store.location.lng),
    radiusKm: String(store.filters.radiusKm || 0),
    category: store.filters.category || 'All',
    q: store.filters.q || ''
  });

  const data = await apiRequest(`/api/farms?${params.toString()}`);
  const lang = store.lang;
  if (data.serviceable === false) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>${escapeHtml(t('notServicingTitle', lang))}</h2>
        <p>${escapeHtml(t('notServicingSub', lang))}</p>
        <button class="btn btn-primary" id="pick-india-loc-btn" type="button">${escapeHtml(t('chooseIndiaLoc', lang))}</button>
      </div>
    `;
    container.querySelector('#pick-india-loc-btn').onclick = () => {
      document.getElementById('location-btn')?.click();
    };
    return;
  }

  const farms = data.farms || [];
  const categories = data.categories || ['All'];
  const farmById = new Map(farms.map((f) => [f.id, f]));

  container.innerHTML = `
    <section class="hero-banner">
      <div>
        <div class="hero-eyebrow">${escapeHtml(t('heroEyebrow', lang))}</div>
        <h1>${escapeHtml(t('heroHeading', lang))}</h1>
        <p>${escapeHtml(t('heroSub', lang))}</p>
        <div class="hero-search-row">
          <div class="search-input-wrap">
            <input
              id="discover-search-input"
              class="search-input"
              type="search"
              placeholder="${escapeHtml(t('searchPlaceholder', lang))}"
              value="${escapeHtml(store.filters.q)}"
            />
          </div>
          <button id="discover-search-btn" class="btn btn-amber" type="button">${escapeHtml(t('searchFresh', lang))}</button>
        </div>
      </div>

      <div class="radar-map-wrap">
        <div class="radar-header">
          <span>📍 Nearby Farms Radar (${farms.length} found)</span>
          <span>Click a pin to visit</span>
        </div>
        ${renderRadarSvg(farms, data.origin, store.filters.radiusKm)}
      </div>
    </section>

    <section class="filter-bar">
      <div class="pill-row" id="category-pills">
        ${categories
          .map(
            (cat) => `
          <button
            class="filter-pill ${store.filters.category === cat ? 'active' : ''}"
            data-category="${escapeHtml(cat)}"
            type="button"
          >${escapeHtml(cat)}</button>`
          )
          .join('')}
      </div>

      <div class="pill-row" id="radius-pills">
        ${[
          { label: t('allDistances', lang), val: 0 },
          { label: 'Within 12 km', val: 12 },
          { label: 'Within 25 km', val: 25 }
        ]
          .map(
            (r) => `
          <button
            class="filter-pill ${store.filters.radiusKm === r.val ? 'active' : ''}"
            data-radius="${r.val}"
            type="button"
          >${r.label}</button>`
          )
          .join('')}
      </div>
    </section>

    ${
      farms.length === 0
        ? `<div class="empty-state">
             <h3>No farms matched that search or radius</h3>
             <p>Try expanding your distance filter or clearing the search box.</p>
             <button class="btn btn-primary" id="reset-filters-btn" type="button">Show All Farms</button>
           </div>`
        : `<section class="farms-grid">
             ${farms
               .map(
                 (farm) => `
               <article class="farm-card">
                 <div class="farm-card-top">
                   <div class="farm-avatar" style="background:${escapeHtml(farm.accentColor)}">${farm.avatarEmoji}</div>
                   <div style="flex:1; min-width:0">
                     <div class="farm-title-row">
                       <h2 class="farm-title">${escapeHtml(farm.name)}</h2>
                       ${farm.verified ? '<span class="verified-tag">✓ Verified</span>' : ''}
                     </div>
                     <div class="farm-meta">
                       📍 <strong>${farm.distanceKm} km</strong> away · ⭐ ${farm.rating} (${farm.reviewCount}) · ${
                         farm.deliversToUser
                           ? `Delivers (${formatRupees(farm.deliveryFeePaise)})`
                           : 'Farm Pickup Only'
                       }
                     </div>
                   </div>
                 </div>

                 <p style="margin:0; font-size:0.9rem; color:var(--muted)">${escapeHtml(farm.tagline)}</p>

                 <div class="tag-list">
                   ${farm.practices.map((p) => `<span class="soft-tag">${escapeHtml(p)}</span>`).join('')}
                 </div>

                 <div class="mini-produce-list">
                   ${farm.featuredProducts
                     .map(
                       (prod) => `
                     <div class="mini-produce-item">
                       <div class="mini-produce-info">
                         <div class="mini-produce-name">${prod.emoji} ${escapeHtml(prod.name)}</div>
                         <div class="mini-produce-price">${formatRupees(prod.pricePaise)} / ${escapeHtml(prod.unit)}</div>
                       </div>
                       <button
                         class="btn btn-secondary btn-sm quick-add-btn"
                         data-farm-id="${farm.id}"
                         data-product-id="${prod.id}"
                         type="button"
                         title="Add to basket"
                       >+ Add</button>
                     </div>`
                     )
                     .join('')}
                 </div>

                 <div class="card-actions">
                   <button class="btn btn-secondary chat-farm-btn" data-farm-id="${farm.id}" type="button">
                     ${escapeHtml(t('chatFarmer', lang))}
                   </button>
                   <button class="btn btn-primary visit-farm-btn" data-farm-id="${farm.id}" type="button">
                     ${escapeHtml(t('visitStorefront', lang))} (${farm.productCount})
                   </button>
                 </div>
               </article>`
               )
               .join('')}
           </section>`
    }
  `;

  const searchInput = container.querySelector('#discover-search-input');
  const applySearch = () => {
    store.filters.q = searchInput.value.trim();
    handlers.renderCurrentView();
  };
  container.querySelector('#discover-search-btn')?.addEventListener('click', applySearch);
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applySearch();
  });

  container.querySelectorAll('#category-pills button').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.filters.category = btn.dataset.category;
      handlers.renderCurrentView();
    });
  });

  container.querySelectorAll('#radius-pills button').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.filters.radiusKm = Number(btn.dataset.radius);
      handlers.renderCurrentView();
    });
  });

  container.querySelector('#reset-filters-btn')?.addEventListener('click', () => {
    store.filters = { q: '', category: 'All', radiusKm: 0 };
    handlers.renderCurrentView();
  });

  container.querySelectorAll('.map-pin, .visit-farm-btn').forEach((el) => {
    el.addEventListener('click', () => {
      handlers.openFarm(Number(el.dataset.farmId));
    });
  });

  container.querySelectorAll('.chat-farm-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.startChatWithFarm(Number(btn.dataset.farmId));
    });
  });

  container.querySelectorAll('.quick-add-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const farm = farmById.get(Number(btn.dataset.farmId));
      const prod = farm?.featuredProducts.find(
        (p) => p.id === Number(btn.dataset.productId)
      );
      if (farm && prod && store.addToCart(farm, prod)) {
        handlers.toast(`Added ${prod.name} to basket`);
      }
    });
  });
}
