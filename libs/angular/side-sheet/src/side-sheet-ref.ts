/* tslint:disable */
import { FocusOrigin } from '@angular/cdk/a11y';
import { DialogRef } from '@angular/cdk/dialog';
import { OverlayRef } from '@angular/cdk/overlay';
import { BasePortalOutlet } from '@angular/cdk/portal';
import { MatDialogContainer, MatDialogRef } from '@angular/material/dialog';
import { _CovalentSideSheetContainerBase } from './side-sheet-container';
import { CovalentSideSheetConfig } from './side-sheet.config';

// Counter for unique dialog ids.
let uniqueId = 0;

// Create a new side sheet ref to change the id of the ref
export class CovalentSideSheetRef<T, R = any> extends MatDialogRef<T, R> {
  /**
   * The side sheet supplies its own container implementation, so the inherited `_containerInstance`
   * cannot describe it.
   */
  readonly sideSheetContainerInstance: _CovalentSideSheetContainerBase;

  constructor(
    public overlayRef: OverlayRef,
    public config: CovalentSideSheetConfig,
    containerInstance: _CovalentSideSheetContainerBase,
    override readonly id: string = `td-side-sheet-${uniqueId++}`
  ) {
    const ref = new DialogRef<R, T>(overlayRef, config);
    super(ref, config, containerInstance as unknown as MatDialogContainer);
    this.sideSheetContainerInstance = containerInstance;
    (ref as { containerInstance: BasePortalOutlet }).containerInstance =
      containerInstance;
  }
}

export function _closeSideSheetVia<R>(
  ref: CovalentSideSheetRef<R>,
  interactionType: FocusOrigin,
  result?: R
) {
  // Some mock dialog ref instances in tests do not have the `_containerInstance` property.
  // For those, we keep the behavior as is and do not deal with the interaction type.
  if (ref.sideSheetContainerInstance !== undefined) {
    ref.sideSheetContainerInstance._closeInteractionType = interactionType;
  }
  return ref.close(result);
}
