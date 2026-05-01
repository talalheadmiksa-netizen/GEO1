// Components
export * from './components/coordinate-picker/coordinate-picker.component';
// NOTE: LocationMapModalComponent is intentionally NOT re-exported here.
// It imports from ui-system (MODAL_DATA, MODAL_REF), and ui-system imports from shared,
// so re-exporting it through this barrel creates a circular dependency that causes
// Angular to see the component as undefined at runtime (ɵcmp error).
// Import it directly: import { LocationMapModalComponent } from '...shared/components/location-map-modal/...'

// Constants
export * from './constants/case-status.map';
export * from './constants/surveyor-status.map';

// Directives
export * from './directives/animate-on-scroll.directive';

// Models
export * from './models/app-config.model';
export * from './models/domain.models';
export * from './models/realtime.models';

// Pipes
export * from './pipes/highlight-text.pipe';
export * from './pipes/translate.pipe';
export * from './pipes/utc-to-local-date.pipe';

// Utilities
export * from './ui-helpers/uiHelpers';
