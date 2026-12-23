import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

type Theme = 'dark' | 'light';
const THEME_KEY = 'gruposae.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly current = signal<Theme>('dark');

  readonly theme = this.current.asReadonly();

  constructor() {
    if (this.isBrowser) this.apply(localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark');
  }

  toggle(): void {
    this.apply(this.current() === 'dark' ? 'light' : 'dark');
  }

  private apply(theme: Theme): void {
    this.current.set(theme);
    if (!this.isBrowser) return;

    document.documentElement.classList.toggle('light', theme === 'light');
    localStorage.setItem(THEME_KEY, theme);
  }
}