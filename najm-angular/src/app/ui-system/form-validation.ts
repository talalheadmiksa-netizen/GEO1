export class FormValidation {
  submitted = false;

  constructor(
    private readonly validBorder: string,
  ) {}

  private readonly invalidBorder =
    'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50';

  isBlank(value: unknown): boolean {
    if (typeof value === 'number') return value === 0;
    return value === null || value === undefined || value === '';
  }

  isCoordInvalid(value: number): boolean {
    return value <= 0;
  }

  inputBorder(value: unknown): string {
    if (!this.submitted) return this.validBorder;
    return this.isBlank(value) ? this.invalidBorder : this.validBorder;
  }

  coordBorder(value: number): string {
    if (!this.submitted) return this.validBorder;
    return this.isCoordInvalid(value) ? this.invalidBorder : this.validBorder;
  }

  showError(value: unknown): boolean {
    return this.submitted && this.isBlank(value);
  }

  showCoordError(value: number): boolean {
    return this.submitted && this.isCoordInvalid(value);
  }

  selectInvalid(value: unknown): boolean {
    return this.submitted && this.isBlank(value);
  }
}
