import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { TdHighlightComponent } from './highlight.component';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyTooltipModule as MatTooltipModule } from '@angular/material/legacy-tooltip';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { TdCopyCodeButtonComponent } from './copy-code-button/copy-code-button.component';

@NgModule({
  imports: [
    CommonModule,
    ClipboardModule,
    MatIconModule,
    MatTooltipModule,
    MatButtonModule,
  ],
  declarations: [TdHighlightComponent, TdCopyCodeButtonComponent],
  exports: [TdHighlightComponent],
})
export class CovalentHighlightModule {}
