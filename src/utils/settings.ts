export type TextSize = 'compact' | 'standard' | 'large';

export interface AppSettings {
  typingEnabled: boolean;
  textSize: TextSize;
  soundMuted: boolean;
  ambientOn: boolean;
}

export const SETTINGS_STORAGE_KEY = 'me_terminus_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  typingEnabled: true,
  textSize: 'standard',
  soundMuted: false,
  ambientOn: false,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const textSize: TextSize =
      parsed.textSize === 'compact' || parsed.textSize === 'large' ? parsed.textSize : 'standard';
    return {
      typingEnabled: typeof parsed.typingEnabled === 'boolean' ? parsed.typingEnabled : true,
      textSize,
      soundMuted: typeof parsed.soundMuted === 'boolean' ? parsed.soundMuted : false,
      ambientOn: typeof parsed.ambientOn === 'boolean' ? parsed.ambientOn : false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Returns true when running inside an offline-only standalone shell
 * (e.g. Android WebViewAssetLoader, file://, or browser offline mode)
 * where relative /api/* Express endpoints do not exist.
 */
export function isStandaloneOfflineRuntime(env?: {
  hostname?: string;
  protocol?: string;
  onLine?: boolean;
}): boolean {
  const hostname =
    env?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const protocol =
    env?.protocol ?? (typeof window !== 'undefined' ? window.location.protocol : '');
  const onLine =
    env?.onLine ?? (typeof navigator !== 'undefined' ? navigator.onLine : true);

  if (onLine === false) return true;
  if (protocol === 'file:' || protocol === 'capacitor:') return true;
  if (hostname === 'appassets.androidplatform.net') return true;
  return false;
}

export function canAttemptServerAi(env?: {
  hostname?: string;
  protocol?: string;
  onLine?: boolean;
}): boolean {
  return !isStandaloneOfflineRuntime(env);
}
