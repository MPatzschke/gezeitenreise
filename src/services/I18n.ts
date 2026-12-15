export type Dict = Record<string, string>;

/** Minimale Uebersetzung: Schluessel -> Text, {platzhalter} werden ersetzt. */
export class I18n {
  private dict: Dict = {};

  set(dict: Dict): void {
    this.dict = dict;
  }

  async load(lang: string): Promise<void> {
    const res = await fetch(`${import.meta.env.BASE_URL}locales/${lang}.json`);
    if (!res.ok) throw new Error(`Sprachdatei fehlt: ${lang}`);
    this.dict = (await res.json()) as Dict;
  }

  has(key: string): boolean {
    return key in this.dict;
  }

  t(key: string, params: Record<string, string | number> = {}): string {
    const text = this.dict[key];
    if (text === undefined) return key;
    return text.replace(/\{(\w+)\}/g, (_m, k: string) => String(params[k] ?? `{${k}}`));
  }
}
