import { Component, ChangeDetectorRef } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';

@Component({
  selector: 'td-dynamic-slider',
  styleUrls: ['./dynamic-slider.component.scss'],
  templateUrl: './dynamic-slider.component.html',
})
export class TdDynamicSliderComponent {
  control!: UntypedFormControl;

  label = '';

  required = false;

  name = '';

  hint = '';

  min?: number;

  max?: number;

  _focused = false;

  constructor(private _changeDetectorRef: ChangeDetectorRef) {}

  _handleBlur(): void {
    this._focused = false;
    setTimeout(() => {
      this._changeDetectorRef.markForCheck();
    });
  }
}
