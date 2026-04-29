import { Type } from '@angular/core';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ModalConfig<T = any> {
  title?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Type<any>;
  size?: ModalSize;
  data?: T;
  showHeader?: boolean;
}
