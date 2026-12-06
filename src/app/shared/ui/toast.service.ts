import { Injectable, signal } from '@angular/core';

export type ToastTone = 'success' | 'error' | 'info';
export interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  success(message: string) {
    this.show('success', message);
  }
  error(message: string) {
    this.show('error', message, 7000);
  }
  info(message: string) {
    this.show('info', message);
  }

  dismiss(id: number) {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(tone: ToastTone, message: string, ttl = 4500) {
    const id = this.nextId++;
    this._toasts.update((list) => [...list.slice(-2), { id, tone, message }]);
    setTimeout(() => this.dismiss(id), ttl);
  }
}
