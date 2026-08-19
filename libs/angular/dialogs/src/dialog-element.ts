import { ElementRef } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

type DialogContainer = MatDialogRef<unknown>['_containerInstance'] & {
  _elementRef: ElementRef<HTMLElement>;
};

/**
 * Resolves the dialog container element. The MDC container applies its `id`
 * through a host binding, so the `getElementById` lookup only resolves once the
 * container view has been checked; reading the element off the container
 * instance covers the callers that run earlier.
 */
export function getDialogElement(
  document: Document,
  dialogRef: MatDialogRef<any>
): HTMLElement {
  return (
    document.getElementById(dialogRef.id) ??
    (dialogRef._containerInstance as DialogContainer)._elementRef.nativeElement
  );
}
