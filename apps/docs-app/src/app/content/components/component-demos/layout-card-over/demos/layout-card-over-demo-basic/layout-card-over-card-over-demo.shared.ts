import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutCardOverDemoBasicComponent } from './layout-card-over-demo-basic.component';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { CovalentLayoutModule } from '@covalent/core/layout';

@NgModule({
  declarations: [LayoutCardOverDemoBasicComponent],
  imports: [
    CommonModule,
    CovalentLayoutModule,
    MatIconModule,
    MatListModule,
    MatButtonModule,
  ],
  exports: [LayoutCardOverDemoBasicComponent],
})
export class LayoutCardOverDemoSharedModule {}
