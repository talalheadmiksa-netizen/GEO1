import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppPageHeaderComponent } from '../../../../layout/app-page-header/app-page-header.component';
import { SidebarComponent } from '../../../../layout/sidebar/sidebar.component';
import { Surveyor } from '../../../../shared/models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { SurveyorsService } from '../../services/surveyors.service';
import { SurveyorsTabComponent } from '../surveyors-tab/surveyors-tab.component';
import { SurveyorsFilterComponent, SurveyorsListFilter } from '../surveyours-filter/surveyors-filter.component';


@Component({
  selector: 'app-surveyors-list',
  standalone: true,
  imports: [CommonModule, SidebarComponent, SurveyorsTabComponent, SurveyorsFilterComponent, TranslatePipe, AppPageHeaderComponent],
  templateUrl: './surveyors-list.component.html',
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
