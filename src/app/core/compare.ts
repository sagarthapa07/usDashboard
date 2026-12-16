import { Injectable, signal } from '@angular/core';

export interface CompareItem {
  slug: string; // friendlyUrl (isi se detail API chalti hai)
  title: string;
}

export const COMPARE_MAX = 3;
const KEY = 'gfu_compare';

@Injectable({ providedIn: 'root' })
export class CompareService {
  items = signal<CompareItem[]>(this.read());

  has(slug: string): boolean {
    return this.items().some((i) => i.slug === slug);
  }

  toggle(item: CompareItem): 'added' | 'removed' | 'full' | 'invalid' {
    if (!item.slug) return 'invalid';
    if (this.has(item.slug)) {
      this.remove(item.slug);
      return 'removed';
    }
    if (this.items().length >= COMPARE_MAX) return 'full';
    this.save([...this.items(), item]);
    return 'added';
  }

  remove(slug: string): void {
    this.save(this.items().filter((i) => i.slug !== slug));
  }

  // Logout par bhi ise call karo
  clear(): void {
    this.save([]);
  }

  private save(list: CompareItem[]): void {
    this.items.set(list);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* SSR ya storage block */
    }
  }

  private read(): CompareItem[] {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    } catch {
      return [];
    }
  }
}