import { CommonModule, NgIf } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ViewChild, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Basti } from '../../models/basti.model';
import { GatNayak, GatNayakCreateInput } from '../../models/gat-nayak.model';
import { BastiService } from '../../services/basti.service';
import { GatNayakService } from '../../services/gat-nayak.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-gat-nayaks',
  standalone: true,
  imports: [
    CommonModule,
    NgIf,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSortModule,
    MatSnackBarModule,
    MatTableModule,
    MatTooltipModule
  ],
  templateUrl: './gat-nayaks.component.html',
  styleUrl: './gat-nayaks.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GatNayaksComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly gatNayakService = inject(GatNayakService);
  private readonly bastiService = inject(BastiService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;

  readonly isAdmin$ = this.authService.isAdmin$;
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly dataSource = new MatTableDataSource<GatNayak>([]);
  readonly displayedColumns = ['name', 'contactNo', 'basti', 'description', 'actions'];
  readonly bastis$ = this.bastiService.getBastis();
  visibleItems: GatNayak[] = [];

  isLoading = true;
  isSaving = false;
  editingId: string | null = null;
  errorMessage = '';
  formMessage = '';

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    contactNo: ['', [Validators.required]],
    bastiId: ['', [Validators.required]],
    basti: ['', [Validators.required]],
    description: ['']
  });

  constructor() {
    this.dataSource.filterPredicate = (item, filter) => {
      const value = filter.trim().toLowerCase();
      return [item.name, item.contactNo, item.basti, item.description ?? ''].join(' ').toLowerCase().includes(value);
    };

    this.dataSource.sortingDataAccessor = (item, column) => {
      switch (column) {
        case 'name':
        case 'contactNo':
        case 'basti':
        case 'description':
          return (item[column] ?? '').toLowerCase();
        default:
          return '';
      }
    };

    this.gatNayakService
      .getGatNayaks()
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
          this.errorMessage = 'Unable to load Gat Nayaks right now.';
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

  private getSortableItemValue(item: GatNayak, column: string): string {
      switch (column) {
        case 'name':
        case 'contactNo':
        case 'basti':
        case 'description':
          return (item[column] ?? '').toLowerCase();
        default:
          return '';
      }
  }

  startCreate(): void {
    this.editingId = null;
    this.form.reset({
      name: '',
      contactNo: '',
      bastiId: '',
      basti: '',
      description: ''
    });
    this.formMessage = '';
  }

  clearSearch(): void {
    this.searchControl.setValue('');
  }

  async editItem(item: GatNayak): Promise<void> {
    if (!item.id) {
      return;
    }

    this.editingId = item.id;
    const bastiId = item.bastiId ?? (item.basti ? await this.resolveBastiId(item.basti) : '');

    this.form.patchValue({
      name: item.name,
      contactNo: item.contactNo,
      bastiId,
      basti: item.basti,
      description: item.description ?? ''
    });
    this.formMessage = '';
  }

  private async resolveBastiId(bastiName: string): Promise<string> {
    const bastis = await firstValueFrom(this.bastis$);
    const normalized = bastiName.trim().toLowerCase();
    const found = bastis.find((b) => b.name.trim().toLowerCase() === normalized);
    if (found?.id) {
      return found.id;
    }

    const newBastiId = await this.bastiService.addBasti({ name: bastiName });
    return newBastiId;
  }

  async onBastiChange(bastiId: string | null | undefined): Promise<void> {
    if (!bastiId) {
      this.form.controls.basti.setValue('');
      return;
    }

    const bastis = await firstValueFrom(this.bastis$);
    const found = bastis.find((b) => b.id === bastiId);
    this.form.controls.basti.setValue(found ? found.name : '');
  }

  async save(): Promise<void> {
    this.formMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: GatNayakCreateInput = this.form.getRawValue();
    this.isSaving = true;

    try {
      if (this.editingId) {
        await this.gatNayakService.updateGatNayak(this.editingId, payload);
        this.snackBar.open('Gat Nayak updated successfully.', 'Close', { duration: 3000 });
      } else {
        await this.gatNayakService.addGatNayak(payload);
        this.snackBar.open('Gat Nayak added successfully.', 'Close', { duration: 3000 });
      }

      this.form.reset({ name: '', contactNo: '', basti: '', description: '' });
      this.editingId = null;
    } catch (error) {
      console.error(error);
      this.formMessage = 'Unable to save Gat Nayak.';
    } finally {
      this.isSaving = false;
    }
  }

  async deleteItem(item: GatNayak): Promise<void> {
    if (!item.id) {
      return;
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Gat Nayak',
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
      await this.gatNayakService.deleteGatNayak(item.id);
      this.snackBar.open('Gat Nayak deleted successfully.', 'Close', { duration: 3000 });
    } catch (error) {
      console.error(error);
      this.snackBar.open('Unable to delete Gat Nayak.', 'Close', { duration: 3000 });
    }
  }
}
