import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideArrowRight, LucideCheck } from '@lucide/angular';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { LanguageService } from '../../../core/services/language.service';
import { SchoolContentService } from '../../../core/services/school-content.service';

let nextFormId = 0;

@Component({
  selector: 'app-inquiry-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmButton,
    HlmInput,
    HlmTextarea,
    HlmLabel,
    LucideArrowRight,
    LucideCheck,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inquiry-form.component.html',
})
export class InquiryFormComponent {
  protected readonly lang = inject(LanguageService);
  private readonly fb = inject(FormBuilder);
  private readonly content = inject(SchoolContentService);
  private readonly http = inject(HttpClient);

  readonly mode = input<'admissions' | 'contact'>('contact');
  protected readonly isAdmissions = computed(() => this.mode() === 'admissions');
  protected readonly gradeOptions = this.content.gradeOptions;
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly noteId = `inquiry-note-${++nextFormId}`;

  protected readonly form = this.fb.nonNullable.group({
    student: [''],
    guardian: ['', Validators.required],
    phone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    grade: ['', Validators.required],
    message: [''],
  });

  constructor() {
    effect(() => {
      const admissions = this.isAdmissions();
      const studentCtrl = this.form.controls.student;
      const messageCtrl = this.form.controls.message;

      if (admissions) {
        studentCtrl.setValidators([Validators.required]);
        messageCtrl.clearValidators();
      } else {
        studentCtrl.clearValidators();
        messageCtrl.setValidators([Validators.required]);
      }
      studentCtrl.updateValueAndValidity({ emitEvent: false });
      messageCtrl.updateValueAndValidity({ emitEvent: false });
    });

    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.submitted()) {
        this.submitted.set(false);
      }
      if (this.submitError()) {
        this.submitError.set(null);
      }
    });
  }

  protected submitInquiry(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    const raw = this.form.getRawValue();
    this.submitting.set(true);
    this.submitError.set(null);
    this.submitted.set(false);

    const request$ = this.isAdmissions()
      ? this.http.post('/api/public/admission-inquiries', {
          student_name: raw.student.trim(),
          parent_name: raw.guardian.trim(),
          class: raw.grade,
          email: raw.email.trim() || null,
          phone: raw.phone.trim(),
          message: raw.message.trim() || null,
        })
      : this.http.post('/api/public/contact-messages', {
          parent_name: raw.guardian.trim(),
          phone: raw.phone.trim(),
          email: raw.email.trim(),
          grade: raw.grade,
          message: raw.message.trim(),
        });

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.form.reset({
          student: '',
          guardian: '',
          phone: '',
          email: '',
          grade: '',
          message: '',
        });
        this.submitted.set(true);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg =
          err?.error?.message ??
          (this.isAdmissions()
            ? this.lang.pick(
                'Could not submit your inquiry right now. Please try again.',
                'अहिले तपाईंको सोधपुछ पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
              )
            : this.lang.pick(
                'Could not send your message right now. Please try again.',
                'अहिले तपाईंको सन्देश पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
              ));
        this.submitError.set(msg);
      },
    });
  }

  protected isInvalid(name: 'student' | 'guardian' | 'phone' | 'email' | 'grade' | 'message'): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }
}
