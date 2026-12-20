import { useSyncExternalStore } from 'react';

/**
 * Centralised feature configuration for the frontend prototype.
 *
 * Future backend equivalent: `StoreSettings` with `posBillingEnabled: Boolean,
 * default false` and `barcodeRequired: Boolean, default false`, managed through
 * an authorized, audited settings API and synchronised to counters. Missing
 * settings always resolve to POS disabled and barcode optional.
 *
 * Feature availability and user permissions are enforced independently: this
 * module only gates feature availability, never permissions.
 */

export interface FeatureConfig {
  posBillingEnabled: boolean;
  barcodeRequired: boolean;
}

export const FEATURE_CONFIG_KEY = 'yaazhi_feature_config_v1';
export const FEATURE_CONFIG_CHANGE_EVENT = 'yaazhi:feature-config-changed';

const DEFAULTS: FeatureConfig = {
  posBillingEnabled: false,
  barcodeRequired: false,
};

function parse(raw: string | null): FeatureConfig {
  if (!raw) return { ...DEFAULTS };
  try {
    const parsed = JSON.parse(raw) as Partial<FeatureConfig> | null;
    return {
      posBillingEnabled: parsed?.posBillingEnabled === true,
      barcodeRequired: parsed?.barcodeRequired === true,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let snapshot: FeatureConfig = parse(
  typeof localStorage !== 'undefined' ? localStorage.getItem(FEATURE_CONFIG_KEY) : null,
);

/** Reads the current config, picking up direct storage writes made elsewhere. */
export function getFeatureConfig(): FeatureConfig {
  const next = parse(localStorage.getItem(FEATURE_CONFIG_KEY));
  if (
    next.posBillingEnabled !== snapshot.posBillingEnabled ||
    next.barcodeRequired !== snapshot.barcodeRequired
  ) {
    snapshot = next;
  }
  return snapshot;
}

export function isPosBillingEnabled(): boolean {
  return getFeatureConfig().posBillingEnabled;
}

export function isBarcodeRequired(): boolean {
  return getFeatureConfig().barcodeRequired;
}

/**
 * Persists the two feature flags. Unknown keys already stored under the same
 * storage entry are preserved so unrelated settings are never overwritten.
 */
export function saveFeatureConfig(next: Partial<FeatureConfig>): FeatureConfig {
  const current = getFeatureConfig();
  const merged: FeatureConfig = {
    posBillingEnabled: next.posBillingEnabled ?? current.posBillingEnabled,
    barcodeRequired: next.barcodeRequired ?? current.barcodeRequired,
  };
  let existing: Record<string, unknown> = {};
  const raw = localStorage.getItem(FEATURE_CONFIG_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        existing = parsed as Record<string, unknown>;
      }
    } catch {
      existing = {};
    }
  }
  localStorage.setItem(
    FEATURE_CONFIG_KEY,
    JSON.stringify({ ...existing, ...merged }),
  );
  snapshot = merged;
  window.dispatchEvent(new Event(FEATURE_CONFIG_CHANGE_EVENT));
  return merged;
}

/** Subscribes to same-tab and cross-tab configuration changes. */
export function subscribeFeatureConfig(callback: () => void): () => void {
  const handler = () => {
    getFeatureConfig();
    callback();
  };
  window.addEventListener(FEATURE_CONFIG_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FEATURE_CONFIG_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function useFeatureConfig(): FeatureConfig {
  return useSyncExternalStore(subscribeFeatureConfig, getFeatureConfig, getFeatureConfig);
}

/**
 * In-memory registry of an active (non-empty) POS checkout. Used so settings
 * changes can require the checkout to be resolved explicitly instead of
 * silently discarding the cart. Never persisted.
 */
let activeCheckout = false;

export function setActiveCheckoutActive(active: boolean): void {
  activeCheckout = active;
}

export function hasActiveCheckout(): boolean {
  return activeCheckout;
}
