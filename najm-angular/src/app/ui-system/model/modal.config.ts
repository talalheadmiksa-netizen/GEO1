import { Type } from '@angular/core';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ModalConfig<T = any, R = any> {
  title?: string;
  component: Type<any>;
  size?: ModalSize;
  data?: T;
  showHeader?: boolean;
}