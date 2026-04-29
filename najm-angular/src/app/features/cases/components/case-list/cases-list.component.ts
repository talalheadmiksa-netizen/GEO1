import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem } from '../../../../shared/models/domain.models';
import { CasesService } from '../../services/cases.service';
import { SidebarComponent } from '../../../../layout/sidebar/sidebar.component';
import { CasesTabComponent } from '../case-tab/cases-tab.component';
import { AppPageHeaderComponent } from '../../../../layout/app-page-header/app-page-header.component';
import { CasesFilterComponent, CasesListFilter } from '../case-filter/cases-filter.component';

@Component({
  selector: 'app-cases-list',
  standalone: true,
  imports: [CommonModule, SidebarComponent, CasesTabComponent, CasesFilterComponent, AppPageHeaderComponent],
  templateUrl: './cases-list.component.html',
})
export class CasesListComponent implements OnInit {
  private readonly casesService = inject(CasesService);

  cases: CaseItem[] = [];
  loading = false;
  currentPage = 1;
  totalPages = 1;
  totalCount = 0;
  pageSize = 10;

  private activeFilter: CasesListFilter = {};
  searchQuery = '';

  ngOnInit(): void {
    this.loadCases();
  }

  loadCases(): void {
    this.loading = true;
    this.casesService.getCasesPaginated({
      ...this.activeFilter,
      search: this.searchQuery || undefined,
      pageNumber: this.currentPage,
      pageSize: this.pageSize,
    }).subscribe({
      next: result => {
        const r = result as any;
        this.cases = r.items ?? [];
        this.totalCount = r.totalCount;
        this.totalPages = Math.ceil(this.totalCount / this.pageSize) || 1;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  onFilterChange(filter: CasesListFilter): void {
    this.activeFilter = filter;
    this.currentPage = 1;
    this.loadCases();
  }

  onReset(): void {
    this.activeFilter = {};
    this.searchQuery = '';
    this.currentPage = 1;
    this.loadCases();
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.loadCases();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadCases();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadCases();
  }
}
