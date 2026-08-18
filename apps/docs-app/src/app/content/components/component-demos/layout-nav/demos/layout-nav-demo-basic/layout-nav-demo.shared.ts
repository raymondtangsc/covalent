import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutNavDemoBasicComponent } from './layout-nav-demo-basic.component';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { CovalentLayoutModule } from '@covalent/core/layout';

@NgModule({
  declarations: [LayoutNavDemoBasicComponent],
  imports: [
    CommonModule,
    CovalentLayoutModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  exports: [LayoutNavDemoBasicComponent],
})
export class LayoutNavDemoSharedModule {}
