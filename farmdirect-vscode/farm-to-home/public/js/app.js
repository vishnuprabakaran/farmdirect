import { apiRequest } from './api.js';
import { renderLanguageOptionsHtml, t } from './i18n.js';
import { store } from './state.js';
import { renderLandingView } from './views/landing.js';
import { renderDiscoverView } from './views/discover.js';
import { renderFarmView } from './views/farm.js';
import { renderMessagesView } from './views/messages.js';
import { renderOrdersView } from './views/orders.js';
import { renderFarmerView } from './views/farmer.js';
import {
  openAuthModal,
  openCartModal,
  openLocationModal
} from './components/modals.js';

const mainEl = document.getElementById('main-content');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

let eventSource = null;

function toast(message, isError = false) {
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function syncChrome() {
  const isLanding = !store.user || store.view === 'landing';
  document.body.classList.toggle('landing-mode', isLanding);
  const lang = store.lang;

  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    if (langSelect.options.length === 0) {
      langSelect.innerHTML = renderLanguageOptionsHtml(lang);
    }
    langSelect.value = lang;
  }

  document.querySelector('.brand-sub').textContent = t('brandSub', lang);
  document.querySelector('.desktop-nav [data-view="discover"]').textContent = t('navDiscover', lang);
  const desktopChat = document.querySelector('.desktop-nav [data-view="messages"]');
  if (desktopChat?.firstChild) desktopChat.firstChild.textContent = `${t('navChat', lang)} `;
  document.querySelector('.desktop-nav [data-view="orders"]').textContent = t('navOrders', lang);
  document.getElementById('nav-farmer-desktop').textContent = t('navFarmer', lang);
  document.querySelector('.cart-btn-label').textContent = t('basket', lang);

  document.querySelector('.mobile-bottom-nav [data-view="discover"] span:last-child').textContent = t('mobileFarms', lang);
  document.querySelector('.mobile-bottom-nav [data-view="messages"] span:nth-child(2)').textContent = t('mobileChat', lang);
  document.querySelector('.mobile-bottom-nav [data-view="orders"] span:last-child').textContent = t('mobileOrders', lang);
  document.getElementById('nav-farmer-mobile').querySelector('span:last-child').textContent = t('mobileFarm', lang);

  document.getElementById('location-label-text').textContent = store.location.label;
  const cartCount = store.getCartCount();
  document.getElementById('cart-count-badge').textContent = String(cartCount);
  document.getElementById('cart-count-mobile').textContent = String(cartCount);

  const isFarmer = store.user?.role === 'farmer';
  document
    .getElementById('nav-farmer-desktop')
    .classList.toggle('hidden', !isFarmer);
  document
    .getElementById('nav-farmer-mobile')
    .classList.toggle('hidden', !isFarmer);

  const authBtn = document.getElementById('auth-btn');
  const logoutBtn = document.getElementById('logout-btn');
  authBtn.textContent = store.user
    ? `${store.user.name.split(' ')[0]} (${store.user.role})`
    : t('signIn', lang);
  logoutBtn.textContent = t('signOut', lang);
  logoutBtn.classList.toggle('hidden', !store.user);

  const unreadDesktop = document.getElementById('nav-unread-desktop');
  const unreadMobile = document.getElementById('nav-unread-mobile');
  const showUnread = store.unreadCount > 0;
  unreadDesktop.classList.toggle('hidden', !showUnread);
  unreadMobile.classList.toggle('hidden', !showUnread);
  unreadDesktop.textContent = String(store.unreadCount);
  unreadMobile.textContent = String(store.unreadCount);

  document.querySelectorAll('[data-view]').forEach((btn) => {
    const active =
      btn.dataset.view === store.view ||
      (store.view === 'farm' && btn.dataset.view === 'discover');
    btn.classList.toggle('active', active);
  });
}

async function refreshUnreadCount() {
  if (!store.user) {
    store.unreadCount = 0;
    syncChrome();
    return;
  }
  try {
    const { conversations } = await apiRequest('/api/conversations');
    store.unreadCount = conversations.reduce(
      (sum, c) => sum + Number(c.unread_count || 0),
      0
    );
    syncChrome();
  } catch {
    // ignore transient poll failures
  }
}

function connectEvents() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  if (!store.user) return;

  eventSource = new EventSource('/api/events');
  eventSource.addEventListener('chat:message', () => {
    refreshUnreadCount();
    if (store.view === 'messages') {
      renderCurrentView();
    } else {
      toast('New message received in Direct Chat');
    }
  });
  eventSource.addEventListener('order:created', (e) => {
    const data = JSON.parse(e.data || '{}');
    toast(`New order received: ${data.order?.order_code || ''}`);
    if (store.view === 'farmer') renderCurrentView();
  });
  eventSource.addEventListener('order:status', (e) => {
    const data = JSON.parse(e.data || '{}');
    toast(`Order ${data.orderCode} is now "${data.orderStatus}"`);
    if (store.view === 'orders') renderCurrentView();
  });
}

async function renderCurrentView() {
  if (!store.user && store.view !== 'landing') {
    store.view = 'landing';
  }
  syncChrome();
  try {
    if (store.view === 'landing' || !store.user) {
      renderLandingView(mainEl, handlers);
    } else if (store.view === 'discover') {
      await renderDiscoverView(mainEl, handlers);
    } else if (store.view === 'farm') {
      await renderFarmView(mainEl, handlers);
    } else if (store.view === 'messages') {
      await renderMessagesView(mainEl, handlers);
    } else if (store.view === 'orders') {
      await renderOrdersView(mainEl, handlers);
    } else if (store.view === 'farmer') {
      await renderFarmerView(mainEl, handlers);
    }
  } catch (err) {
    console.error('[FarmDirect] renderCurrentView error:', err);
    mainEl.innerHTML = `
      <div class="empty-state">
        <h3>⚠️ Something went wrong loading this view</h3>
        <p><strong>${err.message}</strong></p>
        <pre style="text-align:left;background:#f3ede3;padding:10px;border-radius:8px;font-size:0.75rem;overflow:auto;max-height:200px">${err.stack || ''}</pre>
        <button class="btn btn-primary" style="margin-top:12px" onclick="location.reload()">Reload Page</button>
      </div>`;
  }
}

function navigate(view) {
  store.view = view;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openFarm(farmId) {
  store.selectedFarmId = farmId;
  navigate('farm');
}

async function startChatWithFarm(farmId, orderId = null) {
  if (!store.user) {
    openAuthModal(modalRoot, handlers, { targetRole: 'customer' });
    return;
  }
  if (store.user.role === 'farmer') {
    toast('Sign in with a Customer account to message other farms.', true);
    return;
  }
  try {
    const data = await apiRequest('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ farmId, orderId })
    });
    store.selectedConversationId = data.conversationId;
    navigate('messages');
  } catch (err) {
    toast(err.message, true);
  }
}

async function logout() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // clear local session regardless
  }
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  store.user = null;
  store.unreadCount = 0;
  store.view = 'landing';
  await renderCurrentView();
  toast('Signed out — choose Farmer or Customer to sign back in');
}

const handlers = {
  navigate,
  openFarm,
  startChatWithFarm,
  logout,
  renderCurrentView,
  connectEvents,
  refreshUnreadCount,
  toast,
  openAuth: (targetRole = null) =>
    openAuthModal(modalRoot, handlers, { targetRole })
};

async function bootstrap() {
  store.subscribe(syncChrome);

  document.getElementById('nav-home-btn').onclick = () =>
    navigate(store.user?.role === 'farmer' ? 'farmer' : store.user ? 'discover' : 'landing');
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });
  document.getElementById('location-btn').onclick = () =>
    openLocationModal(modalRoot, handlers);
  document.getElementById('open-cart-btn').onclick = () =>
    openCartModal(modalRoot, handlers);
  document.getElementById('mobile-cart-btn').onclick = () =>
    openCartModal(modalRoot, handlers);
  document.getElementById('auth-btn').onclick = () =>
    openAuthModal(modalRoot, handlers, {
      targetRole: store.user?.role || null
    });
  document.getElementById('logout-btn').onclick = logout;
  document.getElementById('lang-select').onchange = (e) => {
    store.setLanguage(e.target.value);
    renderCurrentView();
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  try {
    const me = await apiRequest('/api/auth/me');
    store.presetLocations = me.presetLocations || [];
    store.user = me.user;

    if (store.user) {
      if (store.user.location_label) {
        store.location = {
          label: store.user.location_label,
          lat: store.user.lat,
          lng: store.user.lng
        };
      }
      store.view = store.user.role === 'farmer' ? 'farmer' : 'discover';
      connectEvents();
      await refreshUnreadCount();
    } else {
      store.view = 'landing';
    }
  } catch (err) {
    toast(err.message, true);
    store.view = 'landing';
  }

  await renderCurrentView();
}

bootstrap();
