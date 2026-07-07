import { AsyncPipe, CommonModule, NgIf } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Member } from '../../models/member.model';
import { MemberService } from '../../services/member.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [
    AsyncPipe,
    CommonModule,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSortModule,
    MatSnackBarModule,
    MatTableModule,
    MatTooltipModule
  ],
  templateUrl: './members.component.html',
  styleUrl: './members.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MembersComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly memberService = inject(MemberService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  @ViewChild(MatPaginator) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly dataSource = new MatTableDataSource<Member>([]);
  readonly isAdmin$ = this.authService.isAdmin$;
  readonly signedIn$ = this.authService.signedIn$;
  readonly displayedColumnsBase = [
    'fullName',
    'contactNo',
    'basti',
    'occupation',
    'description',
    'havingUniform',
    'gatNayakName'
  ];

  displayedColumns = [...this.displayedColumnsBase];
  visibleMembers: Member[] = [];
  isLoading = true;
  errorMessage = '';

  constructor() {
    this.dataSource.filterPredicate = (member, filter) => {
      const value = filter.trim().toLowerCase();
      const haystack = [
        member.fullName,
        member.contactNo,
        member.basti,
        member.occupation,
        member.description,
        member.gatNayakName
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(value);
    };

    this.dataSource.sortingDataAccessor = (member, column) => {
      switch (column) {
        case 'havingUniform':
          return member.havingUniform ? 1 : 0;
        case 'fullName':
        case 'contactNo':
        case 'basti':
        case 'occupation':
        case 'description':
        case 'gatNayakName':
          return (member[column] ?? '').toLowerCase();
        default:
          return '';
      }
    };

    this.memberService
      .getMembers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (members) => {
          this.dataSource.data = members;
          this.isLoading = false;
          this.attachTableControls();
          this.refreshVisibleMembers();
        },
        error: (error) => {
          console.error(error);
          this.isLoading = false;
          this.errorMessage = 'Unable to load members right now.';
        }
      });

    this.searchControl.valueChanges
      .pipe(debounceTime(200), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.dataSource.filter = value.trim().toLowerCase();
        this.paginator?.firstPage();
        this.refreshVisibleMembers();
      });

    this.signedIn$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((signedIn) => {
      this.displayedColumns = signedIn ? [...this.displayedColumnsBase, 'actions'] : [...this.displayedColumnsBase];
    });
  }

  ngAfterViewInit(): void {
    this.attachTableControls();
    this.sort?.sortChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.refreshVisibleMembers();
    });
    this.refreshVisibleMembers();
  }

  private attachTableControls(): void {
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }

    if (this.sort) {
      this.dataSource.sort = this.sort;
    }
  }

  private refreshVisibleMembers(): void {
    const items = [...this.dataSource.filteredData];
    const active = this.sort?.active ?? '';
    const direction = this.sort?.direction ?? '';

    if (active && direction) {
      items.sort((left, right) => {
        const leftValue = this.getSortableMemberValue(left, active);
        const rightValue = this.getSortableMemberValue(right, active);
        const comparison = leftValue.localeCompare(rightValue, undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? comparison : -comparison;
      });
    }

    this.visibleMembers = items;
  }

  private getSortableMemberValue(member: Member, column: string): string {
    switch (column) {
      case 'havingUniform':
        return member.havingUniform ? '1' : '0';
      case 'fullName':
      case 'contactNo':
      case 'basti':
      case 'occupation':
      case 'description':
      case 'gatNayakName':
        return (member[column] ?? '').toLowerCase();
      default:
        return '';
    }
  }

  addMember(): void {
    void this.router.navigateByUrl('/members/new');
  }

  editMember(member: Member): void {
    if (!member.id) {
      return;
    }

    void this.router.navigate(['/members', member.id, 'edit']);
  }

  async deleteMember(member: Member): Promise<void> {
    if (!member.id) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Member',
        message: `Delete ${member.fullName}? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());

    if (!confirmed) {
      return;
    }

    try {
      await this.memberService.deleteMember(member.id);
      this.snackBar.open('Member deleted successfully.', 'Close', { duration: 3000 });
    } catch (error) {
      console.error(error);
      this.snackBar.open('Unable to delete member.', 'Close', { duration: 3000 });
    }
  }

  clearSearch(): void {
    this.searchControl.setValue('');
  }
}
