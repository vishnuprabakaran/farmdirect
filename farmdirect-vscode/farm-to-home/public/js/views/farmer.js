import { apiRequest, escapeHtml, formatRupees } from '../api.js';
import { store } from '../state.js';

const NEXT_STATUS_ACTION = {
  pending:   { next: 'confirmed',  label: '✓ Confirm Order' },
  confirmed: { next: 'harvesting', label: '🌾 Start Harvest' },
  harvesting:{ next: 'ready',      label: '📦 Mark Ready / Dispatched' },
  ready:     { next: 'completed',  label: '✅ Mark Completed' }
};

export async function renderFarmerView(container, handlers) {
  if (!store.user || store.user.role !== 'farmer') {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Farmer Operations Dashboard</h2>
        <p>Sign in with a Farmer mail ID to manage harvest inventory, incoming orders, and earnings.</p>
        <button class="btn btn-amber" id="switch-to-farmer-now" type="button">Farmer Sign In</button>
      </div>
    `;
    container.querySelector('#switch-to-farmer-now').onclick = () => handlers.openAuth('farmer');
    return;
  }

  const data = await apiRequest('/api/farmer/dashboard');
  const { farm, metrics, products, orders } = data;
  const today = new Date().toISOString().slice(0, 10);

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px">
      <div>
        <h1 style="margin:0;font-family:var(--font-serif)">${farm.avatarEmoji} ${escapeHtml(farm.name)}</h1>
        <div style="font-size:0.86rem;color:var(--muted)">
          Manage your harvest stock, set prices, fulfill orders, and reply to buyers.
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary" id="farmer-open-inbox" type="button">
          💬 Customer Inbox ${metrics.unreadMessages > 0 ? `<span class="badge-count">${metrics.unreadMessages}</span>` : ''}
        </button>
        <button class="btn btn-primary" id="toggle-add-prod" type="button">+ Add Produce & Set Price</button>
      </div>
    </div>

    <!-- KPI Cards -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Earnings</div>
        <div class="kpi-value">${formatRupees(metrics.totalRevenuePaise)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Orders</div>
        <div class="kpi-value">${metrics.activeOrders}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Total Orders</div>
        <div class="kpi-value">${metrics.totalOrders}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Low Stock Alerts (≤8)</div>
        <div class="kpi-value" style="color:${metrics.lowStockCount > 0 ? 'var(--amber)' : 'var(--forest)'}">${metrics.lowStockCount}</div>
      </div>
    </section>

    <!-- Add New Produce Form (collapsible) -->
    <section class="panel" id="add-product-panel" style="display:none">
      <h2 style="margin:0 0 4px;font-size:1.1rem">🌱 Add New Produce &amp; Set Your Price</h2>
      <p style="margin:0 0 14px;font-size:0.84rem;color:var(--muted)">
        You set the price — it goes live instantly on your storefront and buyers see it directly with no middleman.
      </p>
      <form id="add-product-form">
        <div class="form-grid-2">
          <div class="field">
            <label>Produce Name *</label>
            <input name="name" required placeholder="e.g., Fresh Coriander Bunches" />
          </div>
          <div class="field">
            <label>Category *</label>
            <select name="category">
              <option>Vegetables</option>
              <option>Leafy Greens</option>
              <option>Fruits</option>
              <option>Dairy &amp; Eggs</option>
              <option>Honey &amp; Pantry</option>
              <option>Grains &amp; Flours</option>
              <option>Spices</option>
              <option>Pantry &amp; Oils</option>
            </select>
          </div>
          <div class="field">
            <label>Your Price (₹) * — You set this directly</label>
            <input name="priceRupees" type="number" min="1" step="0.5" required placeholder="e.g., 45" />
          </div>
          <div class="field">
            <label>Unit / Quantity *</label>
            <input name="unit" required value="1 kg" placeholder="e.g., 500 g, 1 L bottle, 6 eggs" />
          </div>
          <div class="field">
            <label>Available Stock Qty *</label>
            <input name="stockQty" type="number" min="0" required value="20" />
          </div>
          <div class="field">
            <label>Harvest Date</label>
            <input name="harvestDate" type="date" value="${today}" />
          </div>
          <div class="field">
            <label>Badge Label (shown on product)</label>
            <input name="badge" value="Picked Today" />
          </div>
          <div class="field">
            <label>Emoji Icon</label>
            <input name="emoji" value="🥬" />
          </div>
        </div>
        <div class="field">
          <label>Short Description</label>
          <input name="description" placeholder="e.g., Naturally grown without sprays, cut at dawn." />
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary" type="submit">✓ Publish Produce at My Price</button>
          <button class="btn btn-secondary" id="cancel-add-prod" type="button">Cancel</button>
        </div>
      </form>
    </section>

    <!-- Inventory with Inline Price & Stock Editing -->
    <section class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:1.12rem">🧺 Harvest Inventory — Set &amp; Update Prices (${products.length})</h2>
        <span style="font-size:0.8rem;color:var(--muted)">Click any price or stock to edit directly</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Produce</th>
              <th>Category</th>
              <th style="min-width:160px">Your Price (₹) — Editable</th>
              <th style="min-width:140px">Stock Qty — Editable</th>
              <th>Harvested</th>
              <th>Listing</th>
              <th>Remove</th>
            </tr>
          </thead>
          <tbody>
            ${products.map(p => `
              <tr data-prod-id="${p.id}">
                <td>
                  <strong>${p.emoji} ${escapeHtml(p.name)}</strong>
                  <div style="font-size:0.76rem;color:var(--muted)">${escapeHtml(p.unit)}</div>
                </td>
                <td><span class="soft-tag">${escapeHtml(p.category)}</span></td>
                <td>
                  <div style="display:flex;align-items:center;gap:6px">
                    <span style="color:var(--muted);font-size:0.9rem">₹</span>
                    <input
                      class="inline-price-input"
                      type="number" min="1" step="0.5"
                      value="${(p.pricePaise / 100).toFixed(2)}"
                      data-id="${p.id}"
                      style="width:80px;padding:5px 7px;border:1px solid var(--border);border-radius:8px;font-size:0.9rem;font-weight:700;color:var(--forest)"
                      title="Edit price — press Enter to save"
                    />
                    <span style="font-size:0.76rem;color:var(--muted)">/ ${escapeHtml(p.unit)}</span>
                  </div>
                  <div class="inline-price-hint" data-id="${p.id}" style="font-size:0.72rem;color:var(--muted);margin-top:2px">Press Enter to save price</div>
                </td>
                <td>
                  <div style="display:flex;align-items:center;gap:6px">
                    <input
                      class="inline-stock-input"
                      type="number" min="0"
                      value="${p.stockQty}"
                      data-id="${p.id}"
                      style="width:70px;padding:5px 7px;border:1px solid var(--border);border-radius:8px;font-size:0.9rem;font-weight:700;${p.stockQty <= 8 ? 'color:var(--amber)' : 'color:var(--text)'}"
                      title="Edit stock — press Enter to save"
                    />
                    <span style="font-size:0.76rem;color:var(--muted)">units</span>
                  </div>
                  ${p.stockQty <= 8 ? `<div style="font-size:0.72rem;color:var(--amber);font-weight:700">⚠️ Low Stock</div>` : ''}
                </td>
                <td style="font-size:0.84rem">${escapeHtml(p.harvestDate)}</td>
                <td>
                  <button class="btn btn-sm toggle-avail-btn ${p.isAvailable ? 'btn-secondary' : 'btn-danger'}"
                    data-id="${p.id}" data-avail="${p.isAvailable ? '0' : '1'}" type="button">
                    ${p.isAvailable ? '👁️ Listed' : '🙈 Hidden'}
                  </button>
                </td>
                <td>
                  <button class="btn btn-danger btn-sm del-prod-btn" data-id="${p.id}" type="button">✕ Remove</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Incoming Orders Table -->
    <section class="panel">
      <h2 style="margin:0 0 12px;font-size:1.12rem">📦 Incoming Orders (${orders.length})</h2>
      ${orders.length === 0
        ? `<p style="color:var(--muted)">No incoming orders yet. Share your storefront link to get your first buyer!</p>`
        : `<div class="table-wrap"><table>
             <thead><tr>
               <th>Order</th><th>Customer</th><th>Items</th>
               <th>Slot &amp; Mode</th><th>Total &amp; Payment</th><th>Status</th><th>Action</th>
             </tr></thead>
             <tbody>
               ${orders.map(o => {
                 const action = NEXT_STATUS_ACTION[o.order_status];
                 return `
                   <tr>
                     <td><strong>${escapeHtml(o.order_code)}</strong></td>
                     <td>
                       <div>${escapeHtml(o.customer_name)}</div>
                       <div style="font-size:0.76rem;color:var(--muted)">${escapeHtml(o.customer_phone || '')}</div>
                     </td>
                     <td style="font-size:0.84rem">${o.items.map(i => `${i.qty}× ${escapeHtml(i.product_name)}`).join('<br/>')}</td>
                     <td>
                       <div>${o.fulfillment_type === 'delivery' ? '🚚 Delivery' : '🧺 Pickup'}</div>
                       <div style="font-size:0.76rem;color:var(--muted)">${escapeHtml(o.scheduled_slot)}</div>
                       ${o.fulfillment_type === 'delivery' && o.delivery_address
                         ? `<div style="font-size:0.72rem;color:var(--muted)">${escapeHtml(o.delivery_address)}</div>` : ''}
                     </td>
                     <td>
                       <strong>${formatRupees(o.total_paise)}</strong>
                       <div style="font-size:0.76rem;color:var(--muted)">${o.payment_method.toUpperCase()} · ${o.payment_status}</div>
                     </td>
                     <td><span class="status-pill ${o.order_status === 'cancelled' ? 'cancelled' : ''}">${escapeHtml(o.order_status)}</span></td>
                     <td>
                       ${action
                         ? `<button class="btn btn-primary btn-sm advance-order-btn" data-id="${o.id}" data-next="${action.next}" type="button">${action.label}</button>`
                         : `<span style="color:var(--muted);font-size:0.8rem">—</span>`
                       }
                     </td>
                   </tr>`;
               }).join('')}
             </tbody>
           </table></div>`
      }
    </section>
  `;

  // --- Add Produce toggle ---
  const addPanel = container.querySelector('#add-product-panel');
  container.querySelector('#toggle-add-prod').onclick = () => {
    const visible = addPanel.style.display !== 'none';
    addPanel.style.display = visible ? 'none' : 'block';
    if (!visible) addPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  container.querySelector('#cancel-add-prod').onclick = () => {
    addPanel.style.display = 'none';
  };

  container.querySelector('#farmer-open-inbox').onclick = () => handlers.navigate('messages');

  // --- Add Produce form submit ---
  container.querySelector('#add-product-form').onsubmit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/api/farmer/products', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      handlers.toast(`${payload.name} published at ₹${payload.priceRupees}!`);
      renderFarmerView(container, handlers);
    } catch (err) {
      handlers.toast(err.message, true);
    }
  };

  // --- Inline price save (Enter key or blur) ---
  container.querySelectorAll('.inline-price-input').forEach(input => {
    const save = async () => {
      const id = input.dataset.id;
      const val = parseFloat(input.value);
      if (!val || val <= 0) { handlers.toast('Enter a valid price above ₹0', true); return; }
      try {
        await apiRequest(`/api/farmer/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ priceRupees: val })
        });
        const hint = container.querySelector(`.inline-price-hint[data-id="${id}"]`);
        if (hint) { hint.textContent = `✓ Saved — ₹${val}`; hint.style.color = 'var(--forest)'; }
        handlers.toast(`Price updated to ₹${val}`);
      } catch (err) {
        handlers.toast(err.message, true);
      }
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    input.addEventListener('blur', save);
  });

  // --- Inline stock save ---
  container.querySelectorAll('.inline-stock-input').forEach(input => {
    const save = async () => {
      const id = input.dataset.id;
      const val = parseInt(input.value, 10);
      if (isNaN(val) || val < 0) return;
      try {
        await apiRequest(`/api/farmer/products/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ stockQty: val })
        });
        handlers.toast(`Stock updated to ${val}`);
      } catch (err) {
        handlers.toast(err.message, true);
      }
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    input.addEventListener('blur', save);
  });

  // --- Toggle listing visibility ---
  container.querySelectorAll('.toggle-avail-btn').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiRequest(`/api/farmer/products/${btn.dataset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isAvailable: btn.dataset.avail === '1' })
        });
        handlers.toast(btn.dataset.avail === '1' ? 'Produce listed on storefront' : 'Produce hidden from buyers');
        renderFarmerView(container, handlers);
      } catch (err) { handlers.toast(err.message, true); }
    };
  });

  // --- Remove produce ---
  container.querySelectorAll('.del-prod-btn').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Remove this produce from your storefront?')) return;
      try {
        await apiRequest(`/api/farmer/products/${btn.dataset.id}`, { method: 'DELETE' });
        handlers.toast('Produce removed');
        renderFarmerView(container, handlers);
      } catch (err) { handlers.toast(err.message, true); }
    };
  });

  // --- Advance order status ---
  container.querySelectorAll('.advance-order-btn').forEach(btn => {
    btn.onclick = async () => {
      try {
        await apiRequest(`/api/orders/${btn.dataset.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: btn.dataset.next })
        });
        handlers.toast(`Order updated to "${btn.dataset.next}"`);
        renderFarmerView(container, handlers);
      } catch (err) { handlers.toast(err.message, true); }
    };
  });
}
