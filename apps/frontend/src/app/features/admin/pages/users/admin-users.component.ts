import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCheckCircle2,
  LucidePencil,
  LucideShield,
  LucideTrash2,
  LucideUserCheck,
  LucideUsers,
  LucideXCircle,
} from '@lucide/angular';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';

export interface UserRoleItem {
  id: number;
  role: string;
  description?: string | null;
}

export interface PortalUserRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  status: number;
  role_id: number | null;
  avatar_url?: string | null;
  last_login_at: string | null;
  created_at: string | null;
  user_role: UserRoleItem | null;
}

interface UsersApiResponse {
  users: {
    data: PortalUserRow[];
    total: number;
  };
  counts: {
    all: number;
    active: number;
    suspended: number;
  };
  stats: {
    total: number;
    active: number;
    suspended: number;
    no_role: number;
  };
  roleKeys: string[];
}

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmAvatarImports,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTableImports,
    HlmTabsImports,
    LucideUsers,
    LucideCheckCircle2,
    LucideXCircle,
    LucideShield,
    LucidePencil,
    LucideUserCheck,
    LucideTrash2,
  ],
  templateUrl: './admin-users.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);
  protected readonly auth = inject(AdminAuthService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly users = signal<PortalUserRow[]>([]);
  protected readonly stats = signal({ total: 0, active: 0, suspended: 0, no_role: 0 });
  protected readonly counts = signal({ all: 0, active: 0, suspended: 0 });
  protected readonly roleKeys = signal<string[]>(['admin', 'teacher', 'student']);

  protected readonly statusTab = signal<'all' | 'active' | 'inactive'>('all');
  protected readonly roleFilter = signal<string>('All');
  protected readonly searchQuery = signal<string>('');

  protected readonly modalOpen = signal(false);
  protected readonly editingUser = signal<PortalUserRow | null>(null);
  protected readonly formError = signal('');

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    phone: [''],
    role: ['teacher', [Validators.required]],
  });

  protected readonly roleLabels: Record<string, string> = {
    admin: 'Admin',
    teacher: 'Teacher',
    student: 'Student',
  };

  protected readonly filteredCount = computed(() => this.users().length);

  ngOnInit(): void {
    this.loadUsers();
  }

  protected loadUsers(): void {
    this.loading.set(true);
    let params = new HttpParams().set('per_page', '100');

    const tab = this.statusTab();
    if (tab !== 'all') {
      params = params.set('tab', tab);
    }

    const role = this.roleFilter();
    if (role && role !== 'All' && role !== 'all') {
      params = params.set('role', role);
    }

    const search = this.searchQuery().trim();
    if (search) {
      params = params.set('search', search);
    }

    this.http.get<UsersApiResponse>('/api/admin/users', { params }).subscribe({
      next: (res) => {
        this.users.set(res.users?.data ?? []);
        this.stats.set(res.stats ?? { total: 0, active: 0, suspended: 0, no_role: 0 });
        this.counts.set(res.counts ?? { all: 0, active: 0, suspended: 0 });
        if (res.roleKeys?.length) {
          this.roleKeys.set(res.roleKeys);
        }
        this.loading.set(false);
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading.set(false);
        this.flash.error(err?.error?.message ?? 'Failed to load users.');
      },
    });
  }

  protected onTabChange(tab: string): void {
    if (tab === 'all' || tab === 'active' || tab === 'inactive') {
      this.statusTab.set(tab);
      this.loadUsers();
    }
  }

  protected onRoleFilterChange(role: string | null | undefined): void {
    this.roleFilter.set(role || 'All');
    this.loadUsers();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.loadUsers();
  }

  protected openEditModal(user: PortalUserRow): void {
    this.editingUser.set(user);
    this.formError.set('');
    this.form.reset({
      name: user.name,
      email: user.email,
      phone: user.phone ?? '',
      role: user.user_role?.role ?? 'teacher',
    });
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingUser.set(null);
    this.formError.set('');
  }

  protected saveUser(): void {
    const editing = this.editingUser();
    if (!editing || this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please fill in name, valid email, and role.');
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Record<string, unknown> = {
      name: raw.name.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim() || null,
      roles: raw.role ? [raw.role] : [],
    };

    this.saving.set(true);
    this.formError.set('');

    this.http.put<{ message: string }>(`/api/admin/users/${editing.id}`, payload).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.closeModal();
        this.flash.success(res.message || 'User updated.');
        this.loadUsers();
      },
      error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
        this.saving.set(false);
        const firstErr = err?.error?.errors
          ? Object.values(err.error.errors).flat()[0]
          : undefined;
        this.formError.set(firstErr ?? err?.error?.message ?? 'Unable to save user.');
      },
    });
  }

  protected toggleStatus(user: PortalUserRow): void {
    this.http.post<{ message: string }>(`/api/admin/users/${user.id}/status`, {}).subscribe({
      next: (res) => {
        this.flash.success(res.message || 'Status updated.');
        this.loadUsers();
      },
      error: (err: { error?: { message?: string } }) => {
        this.flash.error(err?.error?.message ?? 'Unable to update user status.');
      },
    });
  }

  protected async deleteUser(user: PortalUserRow): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete User Account',
      message: `Delete login account for ${user.name} (${user.email})? This cannot be undone.`,
      confirmText: 'Delete User',
    });
    if (!ok) {
      return;
    }

    this.http.delete<{ message: string }>(`/api/admin/users/${user.id}`).subscribe({
      next: (res) => {
        this.flash.success(res.message || 'User deleted.');
        this.loadUsers();
      },
      error: (err: { error?: { message?: string } }) => {
        this.flash.error(err?.error?.message ?? 'Unable to delete user.');
      },
    });
  }

  protected initials(name: string): string {
    return (
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'U'
    );
  }

  protected roleLabel(role?: string | null): string {
    if (!role) return 'No Role';
    return this.roleLabels[role] ?? role;
  }

  protected formatDate(value: string | null): string {
    if (!value) return 'Never';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
}
