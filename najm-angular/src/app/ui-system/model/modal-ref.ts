// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class ModalRef<R = any> {
  private resolveFn!: (value: R | null) => void;

  result: Promise<R | null>;

  private onClose!: () => void;

  constructor() {
    this.result = new Promise((resolve) => {
      this.resolveFn = resolve;
    });
  }

  _registerOnClose(fn: () => void) {
    this.onClose = fn;
  }

  close(result?: R) {
    this.resolveFn(result ?? null);

    if (this.onClose) {
      this.onClose();
    }
  }
}
