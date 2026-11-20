import { Injectable, signal } from '@angular/core';

export type NotiType = 'success' | 'error' | 'warning' | 'info';

export interface NotiItem {
  id: number;
  type: NotiType;
  title: string;
  message: string;
}

const DEFAULT_TITLE: Record<NotiType, string> = {
  success: 'SUCCESS',
  error: 'ERROR',
  warning: 'WARNING',
  info: 'INFO',
};

const MAX_VISIBLE = 4; // isse zyada ho to sabse purani hat jaati hai

@Injectable({ providedIn: 'root' })
export class NotiPopupService {
  private nextId = 1;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  // Component isi signal ko read karta hai
  readonly items = signal<NotiItem[]>([]);

  show(type: NotiType, message: string, title?: string, duration = 3500): void {
    const id = this.nextId++;
    const item: NotiItem = { id, type, title: title ?? DEFAULT_TITLE[type], message };

    this.items.update((list) => {
      const next = [...list, item];
      // Limit se zyada ho gaye to purane hatao (unke timers bhi)
      while (next.length > MAX_VISIBLE) {
        const old = next.shift()!;
        this.clearTimer(old.id);
      }
      return next;
    });

    if (duration > 0) {
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), duration),
      );
    }
  }

  success(message: string, title?: string, duration?: number): void {
    this.show('success', message, title, duration);
  }

  error(message: string, title?: string, duration = 5000): void {
    this.show('error', message, title, duration);
  }

  warning(message: string, title?: string, duration?: number): void {
    this.show('warning', message, title, duration);
  }

  info(message: string, title?: string, duration?: number): void {
    this.show('info', message, title, duration);
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.items.update((list) => list.filter((n) => n.id !== id));
  }

  clear(): void {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    this.items.set([]);
  }

  private clearTimer(id: number): void {
    const t = this.timers.get(id);
    if (t) clearTimeout(t);
    this.timers.delete(id);
  }
}