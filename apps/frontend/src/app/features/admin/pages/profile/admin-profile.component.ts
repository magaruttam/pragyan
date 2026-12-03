import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideEye, LucideEyeOff, LucideKeyRound, LucideSave, LucideUser, LucideX } from '@lucide/angular';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminFlashService } from '../../services/admin-flash.service';

interface ProfileResponse {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string;
    gender: string;
    status: number;
    role: string;
    role_label: string;
    avatar_url?: string;
    last_login_at: string | null;
  };
}

@Component({
  selector: 'app-admin-profile',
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
    LucideUser,
    LucideKeyRound,
    LucideSave,
    LucideEye,
    LucideEyeOff,
    LucideX,
  ],
  templateUrl: './admin-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'imagePreviewOpen.set(false)',
  },
})
export class AdminProfileComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  protected readonly auth = inject(AdminAuthService);

  protected readonly loading = signal(true);
  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly profileError = signal('');
  protected readonly passwordError = signal('');

  protected readonly roleLabel = signal('User');
  protected readonly accountStatus = signal<number>(1);
  protected readonly avatarUrl = signal<string>('');
  protected readonly imagePreviewOpen = signal(false);
  protected readonly lastLoginAt = signal<string | null>(null);

  protected readonly showCurrentPw = signal(false);
  protected readonly showNewPw = signal(false);
  protected readonly showConfirmPw = signal(false);

  protected readonly profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: [''],
    gender: [''],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    current_password: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.loadProfile();
  }

  protected loadProfile(): void {
    this.loading.set(true);
    this.http.get<ProfileResponse>('/api/profile').subscribe({
      next: (res) => {
        const u = res.user;
        this.profileForm.patchValue({
          name: u.name ?? '',
          email: u.email ?? '',
          phone: u.phone ?? '',
          gender: u.gender ?? '',
        });
        this.roleLabel.set(u.role_label || 'User');
        this.accountStatus.set(Number(u.status ?? 1));
        this.avatarUrl.set(u.avatar_url || '');
        this.lastLoginAt.set(u.last_login_at ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.flash.error('Unable to load your profile.');
      },
    });
  }

  protected saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.profileError.set('Please enter a valid name and email.');
      return;
    }

    const raw = this.profileForm.getRawValue();
    this.savingProfile.set(true);
    this.profileError.set('');

    this.http
      .patch<{ message: string }>('/api/profile', {
        name: raw.name.trim(),
        email: raw.email.trim(),
        phone: raw.phone.trim() || null,
        gender: raw.gender || null,
      })
      .subscribe({
        next: (res) => {
          this.savingProfile.set(false);
          this.flash.success(res.message || 'Profile updated.');
          this.auth.refreshMe$().subscribe({ error: () => undefined });
        },
        error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
          this.savingProfile.set(false);
          const firstErr = err?.error?.errors
            ? Object.values(err.error.errors).flat()[0]
            : undefined;
          this.profileError.set(firstErr ?? err?.error?.message ?? 'Unable to update profile.');
        },
      });
  }

  protected savePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.passwordError.set('Please fill in all password fields (minimum 8 characters).');
      return;
    }

    const raw = this.passwordForm.getRawValue();
    if (raw.password !== raw.password_confirmation) {
      this.passwordError.set('New password and confirmation do not match.');
      return;
    }

    this.savingPassword.set(true);
    this.passwordError.set('');

    this.http.put<{ message: string }>('/api/profile/password', raw).subscribe({
      next: (res) => {
        this.savingPassword.set(false);
        this.passwordForm.reset({
          current_password: '',
          password: '',
          password_confirmation: '',
        });
        this.flash.success(res.message || 'Password updated successfully.');
      },
      error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
        this.savingPassword.set(false);
        const firstErr = err?.error?.errors
          ? Object.values(err.error.errors).flat()[0]
          : undefined;
        this.passwordError.set(firstErr ?? err?.error?.message ?? 'Unable to update password.');
      },
    });
  }

  protected initials(): string {
    const name = this.profileForm.controls.name.value || this.auth.currentUser()?.name || 'U';
    return (
      name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'U'
    );
  }
}
