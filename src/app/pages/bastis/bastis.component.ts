import { CommonModule, NgIf } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Basti, BastiCreateInput } from '../../models/basti.model';
import { BastiService } from '../../services/basti.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-bastis',
  standalone: true,
  imports: [
    CommonModule,
    NgIf,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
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
  templateUrl: './bastis.component.html',
  styleUrl: './bastis.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BastisComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly bastiService = inject(BastiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;

  readonly isAdmin$ = this.authService.isAdmin$;
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly dataSource = new MatTableDataSource<Basti>([]);
  readonly displayedColumns = ['name', 'actions'];
  visibleItems: Basti[] = [];

  isLoading = true;
  isSaving = false;
  editingId: string | null = null;
  errorMessage = '';
  formMessage = '';

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]]
  });

  constructor() {
    this.dataSource.filterPredicate = (item, filter) => {
      const value = filter.trim().toLowerCase();
      return [item.name].join(' ').toLowerCase().includes(value);
    };

    this.dataSource.sortingDataAccessor = (item, column) => {
      switch (column) {
        case 'name':
          return (item[column] ?? '').toLowerCase();
        default:
          return '';
      }
    };

    this.bastiService
      .getBastis()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.dataSource.data = items;
          this.isLoading = false;
          this.attachTableControls();
          this.refreshVisibleItems();
        },
        error: (error) => {
          console.error(error);
          this.isLoading = false;
          this.errorMessage = 'Unable to load Bastis right now.';
        }
      });

    this.searchControl.valueChanges
      .pipe(debounceTime(200), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.dataSource.filter = value.trim().toLowerCase();
        this.paginator?.firstPage();
        this.refreshVisibleItems();
      });
  }

  ngAfterViewInit(): void {
    this.attachTableControls();
    this.sort?.sortChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.refreshVisibleItems();
    });
    this.refreshVisibleItems();
  }

  private attachTableControls(): void {
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
    }

    if (this.sort) {
      this.dataSource.sort = this.sort;
    }
  }

  private refreshVisibleItems(): void {
    const items = [...this.dataSource.filteredData];
    const active = this.sort?.active ?? '';
    const direction = this.sort?.direction ?? '';

    if (active && direction) {
      items.sort((left, right) => {
        const leftValue = this.getSortableItemValue(left, active);
        const rightValue = this.getSortableItemValue(right, active);
        const comparison = leftValue.localeCompare(rightValue, undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? comparison : -comparison;
      });
    }

    this.visibleItems = items;
  }

  private getSortableItemValue(item: Basti, column: string): string {
    switch (column) {
      case 'name':
        return (item[column] ?? '').toLowerCase();
      default:
        return '';
    }
  }

  startCreate(): void {
    this.editingId = null;
    this.form.reset({ name: '' });
    this.formMessage = '';
  }

  clearSearch(): void {
    this.searchControl.setValue('');
  }

  editItem(item: Basti): void {
    if (!item.id) {
      return;
    }

    this.editingId = item.id;
    this.form.patchValue({ name: item.name });
    this.formMessage = '';
  }

  async save(): Promise<void> {
    this.formMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: BastiCreateInput = this.form.getRawValue();
    this.isSaving = true;

    try {
      if (this.editingId) {
        await this.bastiService.updateBasti(this.editingId, payload);
        this.snackBar.open('Basti updated successfully.', 'Close', { duration: 3000 });
      } else {
        await this.bastiService.addBasti(payload);
        this.snackBar.open('Basti added successfully.', 'Close', { duration: 3000 });
      }

      this.form.reset({ name: '' });
      this.editingId = null;
    } catch (error) {
      console.error(error);
      this.formMessage = 'Unable to save Basti.';
    } finally {
      this.isSaving = false;
    }
  }

  async deleteItem(item: Basti): Promise<void> {
    if (!item.id) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Basti',
        message: `Delete ${item.name}? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) {
      return;
    }

    try {
      await this.bastiService.deleteBasti(item.id);
      this.snackBar.open('Basti deleted successfully.', 'Close', { duration: 3000 });
    } catch (error) {
      console.error(error);
      this.snackBar.open('Unable to delete Basti.', 'Close', { duration: 3000 });
    }
  }
}
