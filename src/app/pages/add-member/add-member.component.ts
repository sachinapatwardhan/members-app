import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { toSignal } from '@angular/core/rxjs-interop';
import { MemberCreateInput } from '../../models/member.model';
import { GatNayakService } from '../../services/gat-nayak.service';
import { MemberService } from '../../services/member.service';

@Component({
  selector: 'app-add-member',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './add-member.component.html',
  styleUrl: './add-member.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AddMemberComponent {
  private readonly fb = inject(FormBuilder);
  private readonly memberService = inject(MemberService);
  private readonly gatNayakService = inject(GatNayakService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  isSaving = false;
  errorMessage = '';
  readonly gatNayaks = toSignal(this.gatNayakService.getGatNayaks(), { initialValue: [] });

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    contactNo: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    basti: ['', [Validators.required]],
    occupation: ['', [Validators.required]],
    description: [''],
    havingUniform: [false],
    gatNayakName: ['', [Validators.required]]
  });

  async submit(): Promise<void> {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: MemberCreateInput = this.form.getRawValue();
    this.isSaving = true;

    try {
      await this.memberService.addMember(payload);
      this.snackBar.open('Member added successfully.', 'Close', { duration: 3000 });
      await this.router.navigateByUrl('/');
    } catch (error) {
      console.error(error);
      this.errorMessage = 'Unable to save member. Please try again.';
    } finally {
      this.isSaving = false;
    }
  }
}
