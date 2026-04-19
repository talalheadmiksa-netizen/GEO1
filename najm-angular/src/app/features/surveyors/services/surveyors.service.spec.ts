import { TestBed } from '@angular/core/testing';

import { SurveyorsService } from './surveyors.service';

describe('SurveyorsService', () => {
  let service: SurveyorsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SurveyorsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
