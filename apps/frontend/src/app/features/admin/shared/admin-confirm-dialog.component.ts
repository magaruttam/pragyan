import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LucideAlertTriangle, LucideTrash2, LucideX } from '@lucide/angular';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { AdminConfirmService } from '../services/admin-confirm.service';

@Component({
  selector: 'app-admin-confirm-dialog',
  standalone: true,
  imports: [HlmCardImports, HlmButton, LucideAlertTriangle, LucideTrash2, LucideX],
  templateUrl: './admin-confirm-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class AdminConfirmDialogComponent {
  protected readonly confirm = inject(AdminConfirmService);

  protected onEscape(): void {
    if (this.confirm.state()) {
      this.confirm.respond(false);
    }
  }
}
