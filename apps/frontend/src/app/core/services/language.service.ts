import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

export type AppLanguage = 'en' | 'ne';

const STORAGE_KEY = 'pragyan_lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly platformId = inject(PLATFORM_ID);
  readonly lang = signal<AppLanguage>(this.readInitialLang());
  readonly isNepali = computed(() => this.lang() === 'ne');

  constructor() {
    this.syncDocumentLang(this.lang());
  }

  setLanguage(lang: AppLanguage): void {
    if (this.lang() === lang) return;
    this.lang.set(lang);
    this.syncDocumentLang(lang);
    if (isPlatformBrowser(this.platformId)) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
  }

  toggleLanguage(): void {
    this.setLanguage(this.lang() === 'en' ? 'ne' : 'en');
  }

  pick<T>(en: T, ne: T): T {
    return this.lang() === 'ne' ? ne : en;
  }

  private readInitialLang(): AppLanguage {
    if (!isPlatformBrowser(this.platformId)) return 'en';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'ne' ? 'ne' : 'en';
    } catch {
      return 'en';
    }
  }

  private syncDocumentLang(lang: AppLanguage): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';
  }
}
