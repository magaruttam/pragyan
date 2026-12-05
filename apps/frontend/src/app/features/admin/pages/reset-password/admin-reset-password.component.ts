import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminDataService } from '../../services/admin-data.service';

@Component({
  selector: 'app-admin-reset-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmButton,
    HlmInput,
    HlmLabel,
    LucideEye,
    LucideEyeOff,
  ],
  templateUrl: './admin-reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AdminAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly data = inject(AdminDataService);

  protected readonly schoolName = this.data.settings().schoolName;
  protected readonly submitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly showConfirm = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

  protected readonly form = this.fb.nonNullable.group({
    email: [
      this.route.snapshot.queryParamMap.get('email') ?? '',
      [Validators.required, Validators.email],
    ],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', [Validators.required]],
  });

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected toggleConfirm(): void {
    this.showConfirm.update((v) => !v);
  }

  protected onSubmit(): void {
    if (!this.token) {
      this.errorMessage.set('Reset token is missing or invalid. Please request a new link.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password, password_confirmation } = this.form.getRawValue();
    if (password !== password_confirmation) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.auth
      .resetPassword$({
        token: this.token,
        email,
        password,
        password_confirmation,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.successMessage.set(
            res.message || 'Your password has been set. Redirecting to sign in...',
          );
          setTimeout(() => {
            void this.router.navigate(['/admin/login'], {
              queryParams: { email },
            });
          }, 1500);
        },
        error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
          this.submitting.set(false);
          const firstFieldError = err?.error?.errors
            ? Object.values(err.error.errors).flat()[0]
            : undefined;
          this.errorMessage.set(
            firstFieldError ?? err?.error?.message ?? 'Unable to save your password.',
          );
        },
      });
  }
}
