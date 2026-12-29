import { apiRequest, escapeHtml, formatDateTime } from '../api.js';
import { store } from '../state.js';

export async function renderMessagesView(container, handlers) {
  if (!store.user) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Direct Farmer–Customer Chat</h2>
        <p>Sign in as a customer or farmer to message directly about harvest dates, custom crates, and pickup times.</p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:14px">
          <button class="btn btn-primary" id="msg-cust-signin" type="button">Customer Sign In</button>
          <button class="btn btn-amber" id="msg-farm-signin" type="button">Farmer Sign In</button>
        </div>
      </div>
    `;
    container.querySelector('#msg-cust-signin').onclick = () => handlers.openAuth('customer');
    container.querySelector('#msg-farm-signin').onclick = () => handlers.openAuth('farmer');
    return;
  }

  const { conversations } = await apiRequest('/api/conversations');
  if (
    conversations.length > 0 &&
    !conversations.some((c) => c.id === store.selectedConversationId)
  ) {
    store.selectedConversationId = conversations[0].id;
  }

  if (conversations.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No conversations yet</h2>
        <p>${
          store.user.role === 'farmer'
            ? 'Customer inquiries about your produce and orders will appear here in real time.'
            : 'Visit any nearby farm and tap "Chat Farmer" to start a direct conversation.'
        }</p>
        <button class="btn btn-primary" id="chat-browse-btn" type="button">Discover Nearby Farms</button>
      </div>
    `;
    container.querySelector('#chat-browse-btn').onclick = () => handlers.navigate('discover');
    return;
  }

  const activeData = await apiRequest(
    `/api/conversations/${store.selectedConversationId}/messages`
  );
  const activeConv = activeData.conversation;
  const messages = activeData.messages || [];

  const quickReplies =
    store.user.role === 'farmer'
      ? [
          'Harvested fresh this morning!',
          'Your order is packed and ready for pickup.',
          'We can set aside an extra bunch for you.'
        ]
      : [
          'Was this batch harvested today?',
          'Can I pick up slightly earlier?',
          'Do you have extra stock available?'
        ];

  container.innerHTML = `
    <section class="chat-layout">
      <aside class="chat-sidebar">
        <div class="chat-sidebar-header">
          💬 Direct Threads (${conversations.length})
        </div>
        <div>
          ${conversations
            .map((c) => {
              const title =
                store.user.role === 'farmer' ? c.customer_name : c.farm_name;
              const sub =
                store.user.role === 'farmer'
                  ? c.customer_location || 'Customer'
                  : c.order_code
                  ? `Order ${c.order_code}`
                  : 'Direct Inquiry';
              return `
                <button
                  class="thread-item ${c.id === activeConv.id ? 'active' : ''}"
                  data-conv-id="${c.id}"
                  type="button"
                >
                  <div style="font-size:1.5rem">${c.avatar_emoji || '🌾'}</div>
                  <div style="flex:1; min-width:0">
                    <div style="display:flex; justify-content:space-between; gap:6px; align-items:center">
                      <strong style="font-size:0.92rem">${escapeHtml(title)}</strong>
                      ${
                        c.unread_count > 0
                          ? `<span class="badge-count">${c.unread_count}</span>`
                          : ''
                      }
                    </div>
                    <div style="font-size:0.75rem; color:var(--forest); font-weight:600">${escapeHtml(sub)}</div>
                    <div class="thread-preview">${escapeHtml(c.last_message || 'Start chatting...')}</div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </aside>

      <div class="chat-main">
        <div class="chat-header">
          <div>
            <strong>${escapeHtml(
              store.user.role === 'farmer' ? activeConv.customer_name : activeConv.farm_name
            )}</strong>
            <div style="font-size:0.78rem; color:var(--muted)">
              ${
                activeConv.order_code
                  ? `Linked to Order ${escapeHtml(activeConv.order_code)}`
                  : 'Direct Farmer–Customer Conversation'
              }
            </div>
          </div>
          ${
            store.user.role !== 'farmer'
              ? `<button class="btn btn-secondary btn-sm" id="chat-visit-farm" type="button">Visit Storefront</button>`
              : ''
          }
        </div>

        <div class="chat-messages" id="chat-scroll-box">
          ${messages
            .map((m) => {
              const mine = m.sender_id === store.user.id;
              return `
                <div class="msg-bubble ${mine ? 'mine' : 'theirs'}">
                  <div>${escapeHtml(m.body)}</div>
                  <div class="msg-meta">${escapeHtml(m.sender_name)} · ${formatDateTime(m.created_at)}</div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="quick-replies">
          ${quickReplies
            .map(
              (qr) =>
                `<button class="quick-reply-btn" type="button" data-qr="${escapeHtml(qr)}">${escapeHtml(qr)}</button>`
            )
            .join('')}
        </div>

        <form class="chat-composer" id="chat-send-form">
          <input id="chat-message-input" type="text" placeholder="Write a message directly..." autocomplete="off" required />
          <button class="btn btn-primary" type="submit">Send</button>
        </form>
      </div>
    </section>
  `;

  const scrollBox = container.querySelector('#chat-scroll-box');
  if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;

  container.querySelectorAll('.thread-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.selectedConversationId = Number(btn.dataset.convId);
      renderMessagesView(container, handlers);
    });
  });

  container.querySelector('#chat-visit-farm')?.addEventListener('click', () => {
    handlers.openFarm(activeConv.farm_id);
  });

  const input = container.querySelector('#chat-message-input');
  container.querySelectorAll('.quick-reply-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.qr;
      input.focus();
    });
  });

  container.querySelector('#chat-send-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try {
      await apiRequest(`/api/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: text })
      });
      await renderMessagesView(container, handlers);
      handlers.refreshUnreadCount();
    } catch (err) {
      handlers.toast(err.message, true);
    }
  });

  handlers.refreshUnreadCount();
}
