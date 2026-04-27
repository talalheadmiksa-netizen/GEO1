import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem } from '../../models/domain.models';
import { CasesService } from '../../features/cases/services/cases.service';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { CasesTabComponent } from '../../features/cases/cases-tab.component';
import { CasesFilterComponent, CasesListFilter } from './cases-filter.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { AppPageHeaderComponent } from '../../layout/app-page-header/app-page-header.component';

@Component({
  selector: 'app-cases-list',
  standalone: true,
  imports: [CommonModule, SidebarComponent, CasesTabComponent, CasesFilterComponent, TranslatePipe, AppPageHeaderComponent],
  template: `
    <div class="flex h-screen overflow-hidden bg-[#f5f7fb]">
      <app-sidebar />

      <div class="flex-1 flex flex-col overflow-hidden">

        <app-page-header
          titleKey="nav.cases"
          subtitleKey="cases.managementCenter"
          searchPlaceholderKey="common.search"
          [searchValue]="searchQuery"
          (search)="onSearch($event)">
        </app-page-header>

        <main class="flex-1 flex flex-col overflow-hidden p-5 gap-4">

          <div class="shrink-0">
            <app-cases-filter
              (filterChange)="onFilterChange($event)"
              (filterReset)="onReset()">
            </app-cases-filter>
          </div>

          <div class="flex-1 min-h-0">
            <app-cases-tab
              [cases]="cases"
              [loading]="loading"
              [currentPage]="currentPage"
              [totalPages]="totalPages"
              [totalCount]="totalCount"
              [pageSize]="pageSize"
              [clickableCaseNumber]="false"
              [highlightQuery]="searchQuery"
              (emitSearch)="onSearch($event)"
              (pageChange)="onPageChange($event)"
              (pageSizeChange)="onPageSizeChange($event)"
              (refresh)="loadCases()">
            </app-cases-tab>
          </div>

        </main>
      </div>
    </div>
  `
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
