import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutNavListDemoBasicComponent } from './layout-nav-list-demo-basic.component';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { CovalentLayoutModule } from '@covalent/core/layout';

@NgModule({
  declarations: [LayoutNavListDemoBasicComponent],
  imports: [
    CommonModule,
    CovalentLayoutModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  exports: [LayoutNavListDemoBasicComponent],
})
export class LayoutNavListDemoSharedModule {}
