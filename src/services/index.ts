import { I18n } from './I18n';
import { SaveService } from './SaveService';

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const save = new SaveService(safeStorage());
export const i18n = new I18n();
export const t = (key: string, params?: Record<string, string | number>): string =>
  i18n.t(key, params);
