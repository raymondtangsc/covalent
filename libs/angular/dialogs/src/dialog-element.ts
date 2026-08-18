import { ElementRef } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

/**
 * The MDC dialog container applies its `id` through a host binding, so looking the
 * dialog up with `getElementById` only works once the container view has been
 * checked. Reading the element off the container instance is timing independent.
 */
type DialogContainer = MatDialogRef<unknown>['_containerInstance'] & {
  _elementRef: ElementRef<HTMLElement>;
};

export function getDialogElement(dialogRef: MatDialogRef<any>): HTMLElement {
  return (dialogRef._containerInstance as DialogContainer)._elementRef
    .nativeElement;
}
