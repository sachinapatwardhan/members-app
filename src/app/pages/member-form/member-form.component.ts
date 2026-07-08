import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { toSignal } from '@angular/core/rxjs-interop';
import { BastiService } from '../../services/basti.service';
import { Basti } from '../../models/basti.model';
import { MemberService } from '../../services/member.service';
import { MemberCreateInput } from '../../models/member.model';
import { GatNayakService } from '../../services/gat-nayak.service';

@Component({
  selector: 'app-member-form',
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
  templateUrl: './member-form.component.html',
  styleUrl: './member-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MemberFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly memberService = inject(MemberService);
  private readonly gatNayakService = inject(GatNayakService);
  private readonly bastiService = inject(BastiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);

  isEditMode = false;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  memberId = '';
  readonly gatNayaks = toSignal(this.gatNayakService.getGatNayaks(), { initialValue: [] });
  readonly bastis$ = this.bastiService.getBastis();

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    contactNo: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    bastiId: ['', [Validators.required]],
    basti: ['', [Validators.required]],
    occupation: ['', [Validators.required]],
    description: [''],
    havingUniform: [false],
    gatNayakName: ['', [Validators.required]]
  });

  constructor() {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      return;
    }

    this.isEditMode = true;
    this.memberId = id;
    void this.loadMember(id);
  }

  private async loadMember(id: string): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const member = await this.memberService.getMemberOnce(id);

      if (!member) {
        this.errorMessage = 'Member not found.';
        return;
      }

      this.form.patchValue({
        fullName: member.fullName,
        contactNo: member.contactNo,
        bastiId: member.bastiId ?? '',
        basti: member.basti,
        occupation: member.occupation,
        description: member.description ?? '',
        havingUniform: member.havingUniform,
        gatNayakName: member.gatNayakName
      });
    } catch (error) {
      console.error(error);
      this.errorMessage = 'Unable to load member details.';
    } finally {
      this.isLoading = false;
    }
  }

  async onBastiChange(bastiId: string | null | undefined): Promise<void> {
    if (!bastiId) {
      this.form.controls.basti.setValue('');
      return;
    }

    const found = await this.bastiService.getBastiOnce(bastiId);
    this.form.controls.basti.setValue(found ? found.name : '');
  }

  async submit(): Promise<void> {
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: MemberCreateInput = this.form.getRawValue();
    this.isSaving = true;

    try {
      if (this.isEditMode) {
        await this.memberService.updateMember(this.memberId, payload);
        this.snackBar.open('Member updated successfully.', 'Close', { duration: 3000 });
      } else {
        await this.memberService.addMember(payload);
        this.snackBar.open('Member added successfully.', 'Close', { duration: 3000 });
      }

      await this.router.navigateByUrl('/members');
    } catch (error) {
      console.error(error);
      this.errorMessage = 'Unable to save member. Please try again.';
    } finally {
      this.isSaving = false;
    }
  }
}
