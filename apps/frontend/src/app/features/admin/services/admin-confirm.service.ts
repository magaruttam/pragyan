import { Injectable, signal } from '@angular/core';

export interface AdminConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export interface AdminConfirmState extends AdminConfirmOptions {
  title: string;
  confirmText: string;
  cancelText: string;
  destructive: boolean;
  resolve: (result: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class AdminConfirmService {
  readonly state = signal<AdminConfirmState | null>(null);

  ask(options: AdminConfirmOptions): Promise<boolean> {
    const existing = this.state();
    if (existing) {
      existing.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.state.set({
        title: options.title ?? 'Confirm Delete',
        message: options.message,
        confirmText: options.confirmText ?? 'Delete',
        cancelText: options.cancelText ?? 'Cancel',
        destructive: options.destructive ?? true,
        resolve,
      });
    });
  }

  respond(result: boolean): void {
    const current = this.state();
    if (!current) return;
    this.state.set(null);
    current.resolve(result);
  }
}
