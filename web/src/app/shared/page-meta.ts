import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { BRAND_NAME } from './brand';

@Injectable({ providedIn: 'root' })
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  set(page: string, description: string) {
    const title = `${page} | ${BRAND_NAME}`;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.removeTag('name="robots"');
  }

  noIndex(page: string) {
    this.title.setTitle(`${page} | ${BRAND_NAME}`);
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
  }
}
