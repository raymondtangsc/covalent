import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MatLegacyTooltipModule as MatTooltipModule } from '@angular/material/legacy-tooltip';
import { MatIconModule } from '@angular/material/icon';

import { TdJsonFormatterComponent } from './json-formatter.component';

@NgModule({
  imports: [CommonModule, MatTooltipModule, MatIconModule],
  declarations: [TdJsonFormatterComponent],
  exports: [TdJsonFormatterComponent],
})
export class CovalentJsonFormatterModule {}
