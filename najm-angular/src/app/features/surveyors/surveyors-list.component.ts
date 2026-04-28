import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Surveyor } from '../../models/domain.models';
import { SurveyorsService } from '../../features/surveyors/services/surveyors.service';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { SurveyorsTabComponent } from '../../features/surveyors/surveyors-tab.component';
import { SurveyorsFilterComponent, SurveyorsListFilter } from './surveyors-filter.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { AppPageHeaderComponent } from '../../layout/app-page-header/app-page-header.component';

@Component({
  selector: 'app-surveyors-list',
  standalone: true,
  imports: [CommonModule, SidebarComponent, SurveyorsTabComponent, SurveyorsFilterComponent, TranslatePipe, AppPageHeaderComponent],
  template: `
    <div class="flex h-screen overflow-hidden bg-[#f5f7fb]">
      <app-sidebar />

      <div class="flex-1 flex flex-col overflow-hidden">

        <app-page-header
          titleKey="nav.surveyors"
          subtitleKey="surveyors.managementCenter"
          searchPlaceholderKey="common.search"
          [searchValue]="searchQuery"
          (search)="onSearch($event)">
        </app-page-header>

        <main class="flex-1 flex flex-col overflow-hidden p-5 gap-4">

          <div class="shrink-0">
            <app-surveyors-filter
              (filterChange)="onFilterChange($event)"
              (filterReset)="onReset()">
            </app-surveyors-filter>
          </div>

          <div class="flex-1 min-h-0">
            <app-surveyors-tab
              [surveyors]="surveyors"
              [loading]="loading"
              [page]="currentPage"
              [totalPages]="totalPages"
              [totalCount]="totalCount"
              [pageSize]="pageSize"
              [clickableName]="false"
              [showMapAction]="false"
              [highlightQuery]="searchQuery"
              (emitSearch)="onSearch($event)"
              (pageChangEmitter)="onPageChange($event)"
              (pageSizeChange)="onPageSizeChange($event)"
              (refresh)="loadSurveyors()">
            </app-surveyors-tab>
          </div>

        </main>
      </div>
    </div>
  `
})
export class SurveyorsListComponent implements OnInit {
  private readonly surveyorsService = inject(SurveyorsService);

  surveyors: Surveyor[] = [];
  loading = false;
  currentPage = 1;
  totalPages = 1;
  totalCount = 0;
  pageSize = 10;

  private activeFilter: SurveyorsListFilter = {};
  searchQuery = '';

  ngOnInit(): void {
    this.loadSurveyors();
  }

  loadSurveyors(): void {
    this.loading = true;
    this.surveyorsService.getSurveyorsPaginated({
      ...this.activeFilter,
      search: this.searchQuery || undefined,
      pageNumber: this.currentPage,
      pageSize: this.pageSize,
    }).subscribe({
      next: result => {
        const r = result as any;
        this.surveyors = r.items ?? [];
        this.totalCount = r.totalCount
        this.totalPages = Math.ceil(this.totalCount / this.pageSize) || 1;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  onFilterChange(filter: SurveyorsListFilter): void {
    this.activeFilter = filter;
    this.currentPage = 1;
    this.loadSurveyors();
  }

  onReset(): void {
    this.activeFilter = {};
    this.searchQuery = '';
    this.currentPage = 1;
    this.loadSurveyors();
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.loadSurveyors();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadSurveyors();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadSurveyors();
  }
}
