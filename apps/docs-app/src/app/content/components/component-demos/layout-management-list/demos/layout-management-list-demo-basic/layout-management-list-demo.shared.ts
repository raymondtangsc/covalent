import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutManagementListDemoBasicComponent } from './layout-management-list-demo-basic.component';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { CovalentLayoutModule } from '@covalent/core/layout';

@NgModule({
  declarations: [LayoutManagementListDemoBasicComponent],
  imports: [
    CommonModule,
    CovalentLayoutModule,
    MatListModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
  ],
  exports: [LayoutManagementListDemoBasicComponent],
})
export class LayoutManagementListDemoSharedModule {}
