import test from 'node:test';
import assert from 'node:assert/strict';

const storage: Record<string, string> = {};
if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => storage[k] ?? null,
    setItem: (k: string, v: string) => { storage[k] = v; },
    removeItem: (k: string) => { delete storage[k]; },
    clear: () => { Object.keys(storage).forEach(k => delete storage[k]); },
  };
}

import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  loadSettings,
  saveSettings,
  isStandaloneOfflineRuntime,
  canAttemptServerAi,
} from '../src/utils/settings';

test('settings - returns defaults when storage is empty or malformed', () => {
  localStorage.clear();
  assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);

  localStorage.setItem(SETTINGS_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
});

test('settings - clamps invalid textSize and non-boolean values safely', () => {
  localStorage.clear();
  localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      typingEnabled: 'yes',
      textSize: 'giant',
      soundMuted: true,
      ambientOn: 1,
    })
  );
  assert.deepEqual(loadSettings(), {
    typingEnabled: true,
    textSize: 'standard',
    soundMuted: true,
    ambientOn: false,
  });
});

test('settings - persists and restores valid user preferences', () => {
  localStorage.clear();
  const custom = {
    typingEnabled: false,
    textSize: 'large' as const,
    soundMuted: true,
    ambientOn: true,
  };
  saveSettings(custom);
  assert.deepEqual(loadSettings(), custom);
});

test('offline detection - treats Android WebViewAssetLoader, file, capacitor, and offline mode as standalone offline', () => {
  assert.equal(isStandaloneOfflineRuntime({ hostname: 'appassets.androidplatform.net', protocol: 'https:', onLine: true }), true);
  assert.equal(isStandaloneOfflineRuntime({ hostname: 'localhost', protocol: 'file:', onLine: true }), true);
  assert.equal(isStandaloneOfflineRuntime({ hostname: 'localhost', protocol: 'capacitor:', onLine: true }), true);
  assert.equal(isStandaloneOfflineRuntime({ hostname: 'example.com', protocol: 'https:', onLine: false }), true);

  assert.equal(canAttemptServerAi({ hostname: 'appassets.androidplatform.net', protocol: 'https:', onLine: true }), false);
  assert.equal(canAttemptServerAi({ hostname: 'example.com', protocol: 'https:', onLine: true }), true);
});
