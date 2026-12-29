import { apiRequest, escapeHtml, formatDateTime, formatRupees } from '../api.js';
import { store } from '../state.js';

const TIMELINE_STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'harvesting', label: 'Harvesting' },
  { key: 'ready', label: 'Ready / Out' },
  { key: 'completed', label: 'Completed' }
];

function getStepIndex(status) {
  if (status === 'pending') return 0;
  if (status === 'confirmed') return 1;
  if (status === 'harvesting') return 2;
  if (status === 'ready') return 3;
  if (status === 'completed') return 4;
  return -1;
}

export async function renderOrdersView(container, handlers) {
  if (!store.user) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Track Your Farm Orders</h2>
        <p>Sign in to view scheduled farm pickups, doorstep deliveries, and payment receipts.</p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:14px">
          <button class="btn btn-primary" id="ord-cust-signin" type="button">Customer Sign In</button>
        </div>
      </div>
    `;
    container.querySelector('#ord-cust-signin').onclick = () => handlers.openAuth('customer');
    return;
  }

  const { orders } = await apiRequest('/api/orders');

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No orders placed yet</h2>
        <p>Browse nearby farms and add dawn-harvested produce to your basket.</p>
        <button class="btn btn-primary" id="ord-browse-btn" type="button">Discover Farms</button>
      </div>
    `;
    container.querySelector('#ord-browse-btn').onclick = () => handlers.navigate('discover');
    return;
  }

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px">
      <h1 style="margin:0; font-family:var(--font-serif)">My Farm Orders (${orders.length})</h1>
      <button class="btn btn-secondary" id="ord-more-btn" type="button">+ Order More Fresh Produce</button>
    </div>

    <div class="orders-list">
      ${orders
        .map((order) => {
          const stepIdx = getStepIndex(order.order_status);
          const isCancelled = order.order_status === 'cancelled';

          return `
            <article class="order-card">
              <div class="order-header">
                <div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap">
                    <span style="font-size:1.25rem">${order.avatar_emoji}</span>
                    <strong style="font-size:1.05rem">${escapeHtml(order.farm_name)}</strong>
                    <span class="soft-tag">${escapeHtml(order.order_code)}</span>
                  </div>
                  <div style="font-size:0.82rem; color:var(--muted); margin-top:4px">
                    ${
                      order.fulfillment_type === 'delivery'
                        ? `🚚 Home Delivery · ${escapeHtml(order.delivery_address)}`
                        : `🧺 Farm Pickup · ${escapeHtml(order.farm_address)}`
                    }
                    <br/>
                    🗓️ Slot: <strong>${escapeHtml(order.scheduled_slot)}</strong> · Ordered ${formatDateTime(order.created_at)}
                  </div>
                </div>
                <div style="text-align:right">
                  <span class="status-pill ${isCancelled ? 'cancelled' : ''}">${escapeHtml(order.order_status)}</span>
                  <div style="font-size:1.15rem; font-weight:800; color:var(--forest); margin-top:6px">
                    ${formatRupees(order.total_paise)}
                  </div>
                  <div style="font-size:0.75rem; color:var(--muted)">
                    ${order.payment_method.toUpperCase()} · ${order.payment_status === 'paid' ? `Paid (${escapeHtml(order.payment_ref || 'Verified')})` : 'Pay on Fulfillment'}
                  </div>
                </div>
              </div>

              ${
                !isCancelled
                  ? `<div class="timeline" style="grid-template-columns: repeat(4, 1fr)">
                       ${TIMELINE_STEPS.map(
                         (step, idx) => `
                         <div class="timeline-step ${idx < stepIdx ? 'done' : ''}">
                           <div class="timeline-bar"></div>
                           <span>${step.label}</span>
                         </div>`
                       ).join('')}
                     </div>`
                  : ''
              }

              <div style="border-top:1px solid var(--border); padding-top:10px; margin-top:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px">
                <div style="font-size:0.86rem">
                  ${order.items
                    .map(
                      (item) =>
                        `<span class="soft-tag" style="margin-right:6px">${item.qty} × ${escapeHtml(item.product_name)} (${escapeHtml(item.unit)})</span>`
                    )
                    .join('')}
                </div>
                <div style="display:flex; gap:8px">
                  <button class="btn btn-secondary btn-sm order-chat-btn" data-farm-id="${order.farm_id}" data-order-id="${order.id}" type="button">
                    💬 Chat Farmer
                  </button>
                  ${
                    order.order_status === 'pending' || order.order_status === 'confirmed'
                      ? `<button class="btn btn-danger btn-sm order-cancel-btn" data-order-id="${order.id}" type="button">Cancel</button>`
                      : ''
                  }
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  container.querySelector('#ord-more-btn').onclick = () => handlers.navigate('discover');

  container.querySelectorAll('.order-chat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      handlers.startChatWithFarm(
        Number(btn.dataset.farmId),
        Number(btn.dataset.orderId)
      );
    });
  });

  container.querySelectorAll('.order-cancel-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiRequest(`/api/orders/${btn.dataset.orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'cancelled' })
        });
        handlers.toast('Order cancelled');
        renderOrdersView(container, handlers);
      } catch (err) {
        handlers.toast(err.message, true);
      }
    });
  });
}
