import { escapeHtml } from '../api.js';
import { renderLanguageOptionsHtml, t } from '../i18n.js';
import { store } from '../state.js';

/**
 * Entry landing page with mixed vegetables & fruits background,
 * all-India language selector, and two portal cards: Farmer and Customer.
 */

export function renderLandingView(container, handlers) {
  const lang = store.lang;

  container.innerHTML = `
    <section class="landing-portal">
      <div class="landing-overlay"></div>

      <div class="landing-lang-wrap">
        <select id="landing-lang-select" class="landing-lang-select" aria-label="${escapeHtml(t('language', lang))}">
          ${renderLanguageOptionsHtml(lang)}
        </select>
      </div>

      <div class="landing-content">
        <div class="landing-brand-pill">
          <img src="/icon.svg" alt="" class="landing-brand-icon" />
          <span>FarmDirect · ${escapeHtml(t('brandSub', lang))}</span>
        </div>

        <h1 class="landing-title">${escapeHtml(t('landingTitle', lang))}</h1>
        <p class="landing-subtitle">${escapeHtml(t('landingSubtitle', lang))}</p>

        <div class="portal-cards-grid">
          <button class="portal-box portal-farmer" id="portal-farmer-btn" type="button">
            <div class="portal-icon-wrap">🚜</div>
            <h2 class="portal-box-title">${escapeHtml(t('farmer', lang))}</h2>
            <p class="portal-box-desc">${escapeHtml(t('farmerCardDesc', lang))}</p>
            <span class="portal-cta">${escapeHtml(t('farmerSignIn', lang))}</span>
          </button>

          <button class="portal-box portal-customer" id="portal-customer-btn" type="button">
            <div class="portal-icon-wrap">🧺</div>
            <h2 class="portal-box-title">${escapeHtml(t('customer', lang))}</h2>
            <p class="portal-box-desc">${escapeHtml(t('customerCardDesc', lang))}</p>
            <span class="portal-cta">${escapeHtml(t('customerSignIn', lang))}</span>
          </button>
        </div>
      </div>
    </section>
  `;

  container.querySelector('#landing-lang-select').addEventListener('change', (e) => {
    store.setLanguage(e.target.value);
    renderLandingView(container, handlers);
  });

  container.querySelector('#portal-farmer-btn').addEventListener('click', () => {
    handlers.openAuth('farmer');
  });

  container.querySelector('#portal-customer-btn').addEventListener('click', () => {
    handlers.openAuth('customer');
  });
}
