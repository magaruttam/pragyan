import { DatePipe, NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideCalendar,
  LucideGraduationCap,
  LucideMegaphone,
  LucideSettings,
  LucideShieldCheck,
  LucideUserCheck,
  LucideUserCircle,
  LucideUserPlus,
  LucideWallet,
} from '@lucide/angular';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    NgComponentOutlet,
    HlmCardImports,
    HlmBadge,
    HlmButton,
    HlmSeparator,
    AdminEmptyStateComponent,
    LucideArrowUpRight,
    LucideCalendar,
    LucideMegaphone,
    LucideGraduationCap,
    LucideUserCheck,
    LucideUserPlus,
    LucideWallet,
    LucideShieldCheck,
    LucideSettings,
    LucideUserCircle,
  ],
  templateUrl: './admin-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardComponent {
  private readonly data = inject(AdminDataService);

  protected readonly today = new Date();
  protected readonly megaphoneIcon = LucideMegaphone;
  protected readonly academicYear = computed(() => this.data.settings().academicYear);
  protected readonly stats = this.data.dashboardStats;
  protected readonly latestNotices = computed(() =>
    this.data.notices().filter((n) => n.publicationState !== 'archived').slice(0, 4),
  );
}
