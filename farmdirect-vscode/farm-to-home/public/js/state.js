/**
 * Client-side application state store with localStorage cart persistence.
 */

import { getSavedLanguage, saveLanguage } from './i18n.js';

const CART_KEY = 'farmdirect_cart_v1';

function loadCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
    if (parsed && Array.isArray(parsed.items)) return parsed;
  } catch {
    // ignore corrupt storage
  }
  return { farmId: null, farmName: '', deliveryFeePaise: 0, pickupSlots: [], items: [] };
}

export const store = {
  user: null,
  lang: getSavedLanguage(),
  presetLocations: [],
  location: {
    label: 'Indiranagar, Bengaluru',
    lat: 12.9784,
    lng: 77.6408
  },
  view: 'discover', // 'discover' | 'farm' | 'messages' | 'orders' | 'farmer'
  selectedFarmId: null,
  selectedConversationId: null,
  unreadCount: 0,
  filters: {
    q: '',
    category: 'All',
    radiusKm: 0
  },
  cart: loadCart(),
  listeners: new Set(),

  setLanguage(code) {
    this.lang = saveLanguage(code);
    this.notify();
  },

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  notify() {
    for (const fn of this.listeners) fn(this);
  },

  saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(this.cart));
  },

  getCartCount() {
    return this.cart.items.reduce((sum, item) => sum + item.qty, 0);
  },

  addToCart(farm, product) {
    if (this.cart.farmId && this.cart.farmId !== farm.id && this.cart.items.length > 0) {
      const replace = window.confirm(
        `Your basket has items from ${this.cart.farmName}. Replace basket with items from ${farm.name}?`
      );
      if (!replace) return false;
      this.cart = {
        farmId: farm.id,
        farmName: farm.name,
        deliveryFeePaise: farm.deliveryFeePaise,
        pickupSlots: farm.pickupSlots || [],
        items: []
      };
    }

    if (!this.cart.farmId) {
      this.cart.farmId = farm.id;
      this.cart.farmName = farm.name;
      this.cart.deliveryFeePaise = farm.deliveryFeePaise;
      this.cart.pickupSlots = farm.pickupSlots || [];
    }

    const existing = this.cart.items.find((i) => i.productId === product.id);
    if (existing) {
      if (existing.qty >= product.stockQty) return false;
      existing.qty += 1;
    } else {
      this.cart.items.push({
        productId: product.id,
        name: product.name,
        unit: product.unit,
        emoji: product.emoji,
        pricePaise: product.pricePaise,
        stockQty: product.stockQty,
        qty: 1
      });
    }
    this.saveCart();
    this.notify();
    return true;
  },

  updateCartQty(productId, delta) {
    const item = this.cart.items.find((i) => i.productId === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      this.cart.items = this.cart.items.filter((i) => i.productId !== productId);
    } else if (item.qty > item.stockQty) {
      item.qty = item.stockQty;
    }
    if (this.cart.items.length === 0) {
      this.clearCart();
      return;
    }
    this.saveCart();
    this.notify();
  },

  clearCart() {
    this.cart = {
      farmId: null,
      farmName: '',
      deliveryFeePaise: 0,
      pickupSlots: [],
      items: []
    };
    this.saveCart();
    this.notify();
  }
};
