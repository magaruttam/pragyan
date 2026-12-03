import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminDataService } from '../../services/admin-data.service';

@Component({
  selector: 'app-admin-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, HlmButton, HlmInput, HlmLabel],
  templateUrl: './admin-forgot-password.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AdminAuthService);
  private readonly data = inject(AdminDataService);

  protected readonly schoolName = this.data.settings().schoolName;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const { email } = this.form.getRawValue();
    this.auth.forgotPassword$(email).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.successMessage.set(
          res.message || 'We have emailed your password setup link.',
        );
      },
      error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
        this.submitting.set(false);
        const firstFieldError = err?.error?.errors
          ? Object.values(err.error.errors).flat()[0]
          : undefined;
        this.errorMessage.set(
          firstFieldError ?? err?.error?.message ?? 'Unable to send password reset link.',
        );
      },
    });
  }
}
