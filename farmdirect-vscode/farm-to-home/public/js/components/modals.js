import { apiRequest, escapeHtml, formatRupees } from '../api.js';
import { t } from '../i18n.js';
import { store } from '../state.js';
import {
  INDIA_POLYGON,
  MAP_BOUNDS,
  isInsideIndia,
  latLngToSvg,
  nearestPresetLabel,
  svgToLatLng
} from '../geo.js';

function closeModal(root) {
  root.innerHTML = '';
}

function renderIndiaMapSvg(selectedLat, selectedLng, presets) {
  const polyPoints = INDIA_POLYGON.map(([lat, lng]) => {
    const { x, y } = latLngToSvg(lat, lng);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const cityDots = presets
    .filter((_, idx) => idx % 2 === 0)
    .map((loc) => {
      const { x, y } = latLngToSvg(loc.lat, loc.lng);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#1F4D36" fill-opacity="0.55"><title>${escapeHtml(loc.label)}</title></circle>`;
    })
    .join('');

  const sel = latLngToSvg(selectedLat, selectedLng);
  const inside = isInsideIndia(selectedLat, selectedLng);

  return `
    <svg id="india-map-svg" class="india-map-svg" viewBox="0 0 ${MAP_BOUNDS.width} ${MAP_BOUNDS.height}" role="img" aria-label="Interactive India map picker">
      <rect width="${MAP_BOUNDS.width}" height="${MAP_BOUNDS.height}" fill="#e6eff4" rx="12"/>
      <text x="14" y="22" font-size="10" font-weight="700" fill="#4f6b7a">Outside India = Not Serviceable</text>
      <polygon points="${polyPoints}" fill="#e3efe5" stroke="#1F4D36" stroke-width="2" stroke-linejoin="round"/>
      ${cityDots}
      <circle cx="${sel.x.toFixed(1)}" cy="${sel.y.toFixed(1)}" r="7" fill="${inside ? '#D96B27' : '#b9382c'}" stroke="#fff" stroke-width="2.5"/>
    </svg>
  `;
}

let cachedDistricts = null;

async function loadIndiaDistricts() {
  if (cachedDistricts) return cachedDistricts;
  const res = await fetch('/data/india-districts.json');
  if (!res.ok) throw new Error('Could not load India districts data');
  cachedDistricts = await res.json();
  return cachedDistricts;
}

export function openLocationModal(root, handlers) {
  let cityFilter = '';
  let statusMsg = '';
  let statusIsError = false;
  let pinLat = store.location.lat;
  let pinLng = store.location.lng;
  let districtMap = cachedDistricts || {};
  let selectedState = '';
  let selectedDistrict = '';
  let allDistrictEntries = [];

  const indexDistricts = (data) => {
    allDistrictEntries = [];
    for (const [state, list] of Object.entries(data)) {
      for (const [district, lat, lng] of list) {
        allDistrictEntries.push({
          state,
          district,
          label: `${district}, ${state}`,
          lat,
          lng
        });
      }
    }
    const states = Object.keys(data).sort();
    if (!selectedState && states.length > 0) {
      selectedState = states.includes('Tamil Nadu') ? 'Tamil Nadu' : states[0];
    }
    if (selectedState && data[selectedState]?.length > 0 && !selectedDistrict) {
      selectedDistrict = data[selectedState][0][0];
    }
  };

  if (cachedDistricts) indexDistricts(cachedDistricts);

  const applyLocation = async (loc) => {
    if (!isInsideIndia(loc.lat, loc.lng)) {
      statusMsg =
        '🚫 We are not servicing in this area. FarmDirect currently serves locations across India only.';
      statusIsError = true;
      render();
      return;
    }

    store.location = loc;
    if (store.user) {
      try {
        const data = await apiRequest('/api/auth/location', {
          method: 'PATCH',
          body: JSON.stringify({
            locationLabel: loc.label,
            lat: loc.lat,
            lng: loc.lng
          })
        });
        store.user = data.user;
      } catch (err) {
        statusMsg = err.message;
        statusIsError = true;
        render();
        return;
      }
    }
    store.notify();
    closeModal(root);
    handlers.renderCurrentView();
    handlers.toast(`Discovery updated to ${loc.label}`);
  };

  const render = () => {
    const presets = store.presetLocations || [];
    const states = Object.keys(districtMap).sort();
    const stateDistricts = selectedState ? districtMap[selectedState] || [] : [];
    const query = cityFilter.trim().toLowerCase();
    const searchPool = allDistrictEntries.length > 0 ? allDistrictEntries : presets;
    const filtered = query
      ? searchPool.filter((loc) => loc.label.toLowerCase().includes(query)).slice(0, 60)
      : stateDistricts.slice(0, 40).map(([district, lat, lng]) => ({
          label: `${district}, ${selectedState}`,
          lat,
          lng
        }));

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-card">
          <div class="modal-header">
            <h2 style="margin:0; font-family:var(--font-serif)">${escapeHtml(t('chooseLocation', store.lang))}</h2>
            <button class="modal-close" id="modal-close-btn" type="button">✕</button>
          </div>

          <button class="btn btn-primary" id="use-gps-btn" type="button" style="width:100%; margin-bottom:10px">
            ${escapeHtml(t('useGps', store.lang))}
          </button>

          ${
            statusMsg
              ? `<div class="loc-alert ${statusIsError ? 'error' : ''}">${escapeHtml(statusMsg)}</div>`
              : ''
          }

          ${
            states.length > 0
              ? `<div class="info-box" style="margin-bottom:10px">
                   <div style="font-size:0.8rem; font-weight:700; color:var(--forest); margin-bottom:8px">
                     📍 All India State &amp; District GPS (${states.length} States/UTs · ${allDistrictEntries.length} Districts)
                   </div>
                   <div class="form-grid-2">
                     <div class="field" style="margin-bottom:6px">
                       <label>State / UT</label>
                       <select id="state-select">
                         ${states
                           .map(
                             (st) =>
                               `<option value="${escapeHtml(st)}" ${st === selectedState ? 'selected' : ''}>${escapeHtml(st)}</option>`
                           )
                           .join('')}
                       </select>
                     </div>
                     <div class="field" style="margin-bottom:6px">
                       <label>District</label>
                       <select id="district-select">
                         ${stateDistricts
                           .map(
                             ([dName]) =>
                               `<option value="${escapeHtml(dName)}" ${dName === selectedDistrict ? 'selected' : ''}>${escapeHtml(dName)}</option>`
                           )
                           .join('')}
                       </select>
                     </div>
                   </div>
                   <button class="btn btn-primary btn-sm" id="apply-district-btn" type="button" style="width:100%">
                     Set GPS to ${escapeHtml(selectedDistrict || 'District')}, ${escapeHtml(selectedState)}
                   </button>
                 </div>`
              : `<div style="font-size:0.82rem; color:var(--muted); margin-bottom:10px">Loading all Indian states &amp; districts...</div>`
          }

          <div class="india-map-box">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:0.8rem; font-weight:700; color:var(--forest)">
              <span>🗺️ Tap anywhere on the India Map</span>
              <span style="color:var(--muted); font-weight:600">${pinLat.toFixed(2)}°N, ${pinLng.toFixed(2)}°E</span>
            </div>
            ${renderIndiaMapSvg(pinLat, pinLng, presets)}
          </div>

          <div class="form-grid-2" style="margin-top:10px; margin-bottom:12px">
            <div class="field" style="margin-bottom:0">
              <label>Latitude</label>
              <input id="manual-lat" type="number" step="0.0001" value="${pinLat}" />
            </div>
            <div class="field" style="margin-bottom:0">
              <label>Longitude</label>
              <input id="manual-lng" type="number" step="0.0001" value="${pinLng}" />
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" id="apply-coords-btn" type="button" style="width:100%; margin-bottom:14px">
            Apply Pinned / Entered GPS Coordinates
          </button>

          <div class="field" style="margin-bottom:8px">
            <label>Search Any District or State (${allDistrictEntries.length || presets.length} locations)</label>
            <input id="city-search-input" type="search" placeholder="Type Madurai, Wayanad, Leh, Jaipur, Cuttack, Pune..." value="${escapeHtml(cityFilter)}" />
          </div>

          <div class="city-scroll-list">
            ${
              filtered.length === 0
                ? `<div style="font-size:0.84rem; color:var(--muted); padding:8px">No matching district — click directly on the India map above or enter coordinates.</div>`
                : filtered
                    .map(
                      (loc) => `
                  <button class="btn btn-secondary btn-sm preset-loc-btn" data-lat="${loc.lat}" data-lng="${loc.lng}" data-label="${escapeHtml(loc.label)}" type="button" style="justify-content:flex-start">
                    📍 ${escapeHtml(loc.label)} <span style="margin-left:auto; font-size:0.72rem; color:var(--muted)">${Number(loc.lat).toFixed(2)}, ${Number(loc.lng).toFixed(2)}</span>
                  </button>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;

    root.querySelector('#modal-close-btn').onclick = () => closeModal(root);
    root.querySelector('#modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') closeModal(root);
    };

    root.querySelector('#state-select')?.addEventListener('change', (e) => {
      selectedState = e.target.value;
      const list = districtMap[selectedState] || [];
      selectedDistrict = list.length > 0 ? list[0][0] : '';
      if (list.length > 0) {
        pinLat = list[0][1];
        pinLng = list[0][2];
      }
      render();
    });

    root.querySelector('#district-select')?.addEventListener('change', (e) => {
      selectedDistrict = e.target.value;
      const match = (districtMap[selectedState] || []).find(
        ([d]) => d === selectedDistrict
      );
      if (match) {
        pinLat = match[1];
        pinLng = match[2];
      }
      render();
    });

    root.querySelector('#apply-district-btn')?.addEventListener('click', () => {
      const match = (districtMap[selectedState] || []).find(
        ([d]) => d === selectedDistrict
      );
      if (!match) return;
      applyLocation({
        label: `${match[0]}, ${selectedState}`,
        lat: match[1],
        lng: match[2]
      });
    });

    const searchEl = root.querySelector('#city-search-input');
    searchEl.oninput = (e) => {
      cityFilter = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const nextInput = root.querySelector('#city-search-input');
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    };

    root.querySelectorAll('.preset-loc-btn').forEach((btn) => {
      btn.onclick = () =>
        applyLocation({
          label: btn.dataset.label,
          lat: Number(btn.dataset.lat),
          lng: Number(btn.dataset.lng)
        });
    });

    root.querySelector('#india-map-svg').onclick = (e) => {
      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * MAP_BOUNDS.width;
      const sy = ((e.clientY - rect.top) / rect.height) * MAP_BOUNDS.height;
      const { lat, lng } = svgToLatLng(sx, sy);
      pinLat = lat;
      pinLng = lng;

      if (!isInsideIndia(lat, lng)) {
        statusMsg = `🚫 We are not servicing in this area (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E is outside India).`;
        statusIsError = true;
        render();
        return;
      }

      const pool = allDistrictEntries.length > 0 ? allDistrictEntries : presets;
      const label = nearestPresetLabel(lat, lng, pool);
      applyLocation({ label, lat, lng });
    };

    root.querySelector('#apply-coords-btn').onclick = () => {
      const lat = Number(root.querySelector('#manual-lat').value);
      const lng = Number(root.querySelector('#manual-lng').value);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        statusMsg = 'Please enter valid latitude and longitude numbers.';
        statusIsError = true;
        render();
        return;
      }
      pinLat = lat;
      pinLng = lng;
      const pool = allDistrictEntries.length > 0 ? allDistrictEntries : presets;
      const label = isInsideIndia(lat, lng)
        ? nearestPresetLabel(lat, lng, pool)
        : `Custom (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
      applyLocation({ label, lat, lng });
    };

    root.querySelector('#use-gps-btn').onclick = () => {
      if (!navigator.geolocation) {
        statusMsg =
          'Geolocation is not supported in this browser. Pick any State & District or tap the India map below.';
        statusIsError = true;
        render();
        return;
      }
      const btn = root.querySelector('#use-gps-btn');
      btn.textContent = '📡 Detecting GPS location...';
      btn.disabled = true;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          pinLat = lat;
          pinLng = lng;
          if (!isInsideIndia(lat, lng)) {
            statusMsg =
              '🚫 Your GPS location is outside India — we are not servicing in this area.';
            statusIsError = true;
            render();
            return;
          }
          const pool = allDistrictEntries.length > 0 ? allDistrictEntries : presets;
          applyLocation({
            label: nearestPresetLabel(lat, lng, pool),
            lat,
            lng
          });
        },
        (err) => {
          if (err && err.code === 1) {
            statusMsg =
              'GPS permission is blocked in this browser/webview (or Windows Location Services is off). Select your State & District or tap the India map below.';
          } else if (err && err.code === 3) {
            statusMsg =
              'GPS timed out on this device. Select your State & District or tap the India map below.';
          } else {
            statusMsg =
              'Device GPS is unavailable right now. Select your State & District or tap the India map below.';
          }
          statusIsError = true;
          render();
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
      );
    };
  };

  render();
  if (!cachedDistricts) {
    loadIndiaDistricts()
      .then((data) => {
        districtMap = data;
        indexDistricts(data);
        render();
      })
      .catch(() => {
        statusMsg = 'Using preset Indian cities (full district list failed to load).';
        render();
      });
  }
}

export function openAuthModal(root, handlers, options = {}) {
  let mode = 'login';
  const targetRole = options.targetRole || null; // 'farmer' | 'customer' | null
  const roleLabel =
    targetRole === 'farmer'
      ? t('farmer', store.lang)
      : targetRole === 'customer'
      ? t('customer', store.lang)
      : 'FarmDirect';

  const render = () => {
    const activeRoleForReg = targetRole || 'customer';
    const placeholderEmail =
      targetRole === 'farmer'
        ? 'farmer@example.com'
        : 'customer@example.com';

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-card">
          <div class="modal-header">
            <h2 style="margin:0; font-family:var(--font-serif)">${
              mode === 'login'
                ? `${roleLabel} Sign In`
                : `Create ${roleLabel} Account`
            }</h2>
            <button class="modal-close" id="modal-close-btn" type="button">✕</button>
          </div>

          <div style="display:flex; gap:8px; margin-bottom:14px">
            <button class="btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="tab-login" type="button">${escapeHtml(t('signIn', store.lang))}</button>
            <button class="btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="tab-register" type="button">${escapeHtml(t('createAccount', store.lang))}</button>
          </div>

          <form id="auth-form">
            ${
              mode === 'register'
                ? `
              <div class="field">
                <label>Full Name</label>
                <input name="name" required placeholder="e.g., Meera Krishnan" />
              </div>
              <div class="field">
                <label>Account Role</label>
                <select name="role" id="reg-role-select">
                  <option value="customer" ${activeRoleForReg === 'customer' ? 'selected' : ''}>Customer (Buy fresh produce)</option>
                  <option value="farmer" ${activeRoleForReg === 'farmer' ? 'selected' : ''}>Farmer (Sell produce &amp; chat with buyers)</option>
                </select>
              </div>
              <div class="field ${activeRoleForReg === 'farmer' ? '' : 'hidden'}" id="reg-farm-wrap">
                <label>Your Farm Name</label>
                <input name="farmName" placeholder="e.g., Green Valley Natural Farm" />
              </div>`
                : ''
            }
            <div class="field">
              <label>${targetRole ? `${escapeHtml(roleLabel)} ${escapeHtml(t('mailId', store.lang))}` : escapeHtml(t('mailId', store.lang))}</label>
              <input name="email" id="auth-email-input" type="email" required placeholder="${placeholderEmail}" />
            </div>
            <div class="field">
              <label>${escapeHtml(t('password', store.lang))}</label>
              <input name="password" id="auth-pass-input" type="password" required placeholder="••••••••" />
            </div>
            <button class="btn ${targetRole === 'farmer' ? 'btn-amber' : 'btn-primary'}" type="submit" style="width:100%">
              ${mode === 'login' ? `Open ${roleLabel} Page` : `Create ${roleLabel} Account`}
            </button>
          </form>
        </div>
      </div>
    `;

    root.querySelector('#modal-close-btn').onclick = () => closeModal(root);
    root.querySelector('#modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') closeModal(root);
    };
    root.querySelector('#tab-login').onclick = () => {
      mode = 'login';
      render();
    };
    root.querySelector('#tab-register').onclick = () => {
      mode = 'register';
      render();
    };
    root.querySelector('#reg-role-select')?.addEventListener('change', (e) => {
      root
        .querySelector('#reg-farm-wrap')
        .classList.toggle('hidden', e.target.value !== 'farmer');
    });

    root.querySelector('#auth-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      if (mode === 'login' && targetRole) {
        payload.role = targetRole;
      }
      try {
        const endpoint =
          mode === 'login' ? '/api/auth/login' : '/api/auth/register';
        const data = await apiRequest(endpoint, {
          method: 'POST',
          body: JSON.stringify(payload)
        });

        if (mode === 'login' && targetRole && data.user.role !== targetRole) {
          await apiRequest('/api/auth/logout', { method: 'POST' });
          handlers.toast(
            `This mail ID belongs to a ${data.user.role} account. Please use a ${targetRole} mail ID.`,
            true
          );
          return;
        }

        store.user = data.user;
        if (data.user.location_label) {
          store.location = {
            label: data.user.location_label,
            lat: data.user.lat,
            lng: data.user.lng
          };
        }
        store.notify();
        closeModal(root);
        handlers.connectEvents();
        handlers.refreshUnreadCount();
        handlers.navigate(data.user.role === 'farmer' ? 'farmer' : 'discover');
        handlers.toast(`Welcome, ${data.user.name}!`);
      } catch (err) {
        handlers.toast(err.message, true);
      }
    };
  };

  render();
}

export function openCartModal(root, handlers) {
  let fulfillmentType = 'delivery';
  let paymentMethod = 'upi';

  const render = () => {
    const cart = store.cart;
    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.pricePaise * item.qty,
      0
    );
    const deliveryFee =
      fulfillmentType === 'delivery' ? cart.deliveryFeePaise || 3500 : 0;
    const total = subtotal + deliveryFee;
    const slots =
      cart.pickupSlots && cart.pickupSlots.length > 0
        ? cart.pickupSlots
        : ['Tomorrow · 7:00 AM – 9:00 AM', 'Tomorrow · 5:00 PM – 7:00 PM'];

    root.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-card">
          <div class="modal-header">
            <h2 style="margin:0; font-family:var(--font-serif)">Your Farm Basket</h2>
            <button class="modal-close" id="modal-close-btn" type="button">✕</button>
          </div>

          ${
            cart.items.length === 0
              ? `<div class="empty-state">
                   <p>Your basket is empty. Add fresh produce from any local farm!</p>
                   <button class="btn btn-primary" id="empty-browse-btn" type="button">Browse Farms</button>
                 </div>`
              : `
                <div style="font-size:0.86rem; color:var(--forest); font-weight:700; margin-bottom:10px">
                  🌾 Ordering directly from ${escapeHtml(cart.farmName)}
                </div>

                <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px">
                  ${cart.items
                    .map(
                      (item) => `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid var(--border); border-radius:10px">
                      <div>
                        <strong>${item.emoji} ${escapeHtml(item.name)}</strong>
                        <div style="font-size:0.78rem; color:var(--muted)">${formatRupees(item.pricePaise)} / ${escapeHtml(item.unit)}</div>
                      </div>
                      <div class="qty-control">
                        <button class="cart-dec" data-id="${item.productId}" type="button">−</button>
                        <span>${item.qty}</span>
                        <button class="cart-inc" data-id="${item.productId}" type="button">+</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>

                <form id="checkout-form">
                  <div class="field">
                    <label>Fulfillment Method</label>
                    <div style="display:flex; gap:8px">
                      <button type="button" class="btn ${fulfillmentType === 'delivery' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="ful-delivery" style="flex:1">
                        🚚 Home Delivery (${formatRupees(cart.deliveryFeePaise || 3500)})
                      </button>
                      <button type="button" class="btn ${fulfillmentType === 'pickup' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="ful-pickup" style="flex:1">
                        🧺 Farm Pickup (Free)
                      </button>
                    </div>
                  </div>

                  <div class="field">
                    <label>Schedule Time Window</label>
                    <select name="scheduledSlot" required>
                      ${slots.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
                    </select>
                  </div>

                  ${
                    fulfillmentType === 'delivery'
                      ? `<div class="field">
                           <label>Delivery Address</label>
                           <input name="deliveryAddress" required placeholder="House / Flat, Street, Landmark" value="${escapeHtml(store.location.label)}" />
                         </div>`
                      : ''
                  }

                  <div class="field">
                    <label>Note to Farmer (Optional)</label>
                    <input name="notes" placeholder="e.g., Prefer medium-ripe tomatoes" />
                  </div>

                  <div class="field">
                    <label>Payment Option</label>
                    <div style="display:flex; gap:6px; flex-wrap:wrap">
                      <button type="button" class="filter-pill ${paymentMethod === 'upi' ? 'active' : ''}" data-pay="upi">UPI (Instant Test)</button>
                      <button type="button" class="filter-pill ${paymentMethod === 'card' ? 'active' : ''}" data-pay="card">Card (Test)</button>
                      <button type="button" class="filter-pill ${paymentMethod === 'cod' ? 'active' : ''}" data-pay="cod">Pay on Delivery/Pickup</button>
                    </div>
                  </div>

                  ${
                    paymentMethod === 'upi'
                      ? `<div class="field">
                           <label>UPI ID</label>
                           <input name="upiId" required placeholder="yourname@okaxis" />
                         </div>`
                      : paymentMethod === 'card'
                      ? `<div class="form-grid-2">
                           <div class="field">
                             <label>Test Card Number</label>
                             <input name="cardNumber" required value="4242 4242 4242 4242" />
                           </div>
                           <div class="field" style="display:grid; grid-template-columns:1fr 1fr; gap:6px">
                             <div>
                               <label>Expiry</label>
                               <input name="expiry" required value="08/29" />
                             </div>
                             <div>
                               <label>CVV</label>
                               <input name="cvv" required value="123" />
                             </div>
                           </div>
                         </div>`
                      : `<div class="info-box" style="margin-bottom:12px">Pay directly via cash or UPI QR when collecting or receiving your harvest.</div>`
                  }

                  <div style="border-top:1px solid var(--border); padding-top:10px; margin-bottom:12px; font-size:0.9rem">
                    <div style="display:flex; justify-content:space-between"><span>Produce Subtotal</span><strong>${formatRupees(subtotal)}</strong></div>
                    <div style="display:flex; justify-content:space-between; color:var(--muted)"><span>Delivery Fee</span><span>${formatRupees(deliveryFee)}</span></div>
                    <div style="display:flex; justify-content:space-between; font-size:1.08rem; margin-top:4px; color:var(--forest)"><strong>Total</strong><strong>${formatRupees(total)}</strong></div>
                  </div>

                  <button class="btn btn-primary" type="submit" style="width:100%">
                    ${paymentMethod === 'cod' ? 'Place Scheduled Order' : `Pay ${formatRupees(total)} & Confirm Order`}
                  </button>
                </form>
              `
          }
        </div>
      </div>
    `;

    root.querySelector('#modal-close-btn').onclick = () => closeModal(root);
    root.querySelector('#modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') closeModal(root);
    };
    root.querySelector('#empty-browse-btn')?.addEventListener('click', () => {
      closeModal(root);
      handlers.navigate('discover');
    });

    root.querySelectorAll('.cart-inc').forEach((btn) => {
      btn.onclick = () => {
        store.updateCartQty(Number(btn.dataset.id), 1);
        render();
      };
    });
    root.querySelectorAll('.cart-dec').forEach((btn) => {
      btn.onclick = () => {
        store.updateCartQty(Number(btn.dataset.id), -1);
        render();
      };
    });

    root.querySelector('#ful-delivery')?.addEventListener('click', () => {
      fulfillmentType = 'delivery';
      render();
    });
    root.querySelector('#ful-pickup')?.addEventListener('click', () => {
      fulfillmentType = 'pickup';
      render();
    });

    root.querySelectorAll('[data-pay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        paymentMethod = btn.dataset.pay;
        render();
      });
    });

    root.querySelector('#checkout-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!store.user) {
        handlers.toast('Please sign in with your Customer account to place an order.', true);
        closeModal(root);
        handlers.openAuth('customer');
        return;
      }

      const fd = new FormData(e.target);
      const formObj = Object.fromEntries(fd.entries());
      try {
        const res = await apiRequest('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            farmId: store.cart.farmId,
            items: store.cart.items.map((i) => ({
              productId: i.productId,
              qty: i.qty
            })),
            fulfillmentType,
            scheduledSlot: formObj.scheduledSlot,
            deliveryAddress: formObj.deliveryAddress || '',
            notes: formObj.notes || '',
            paymentMethod,
            paymentDetails: {
              upiId: formObj.upiId,
              cardNumber: formObj.cardNumber,
              expiry: formObj.expiry,
              cvv: formObj.cvv
            }
          })
        });
        store.clearCart();
        closeModal(root);
        handlers.toast(`Order ${res.order.order_code} confirmed!`);
        handlers.navigate('orders');
      } catch (err) {
        handlers.toast(err.message, true);
      }
    });
  };

  render();
}
