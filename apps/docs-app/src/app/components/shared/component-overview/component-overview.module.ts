import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MatLegacyCardModule as MatCardModule } from '@angular/material/legacy-card';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';

import { ComponentOverviewComponent } from './component-overview.component';

import { RouterModule } from '@angular/router';
import { DocumentationToolsModule } from '../../../documentation-tools';
import { CovalentCommonModule } from '@covalent/core/common';
import { CovalentFileModule } from '@covalent/core/file';
@NgModule({
  declarations: [ComponentOverviewComponent],
  exports: [ComponentOverviewComponent],
  imports: [
    /** Angular Modules */
    CommonModule,
    RouterModule,
    /** Material Modules */
    MatListModule,
    MatIconModule,
    MatCardModule,
    /** Covalent Modules */
    CovalentCommonModule,
    DocumentationToolsModule,
    CovalentFileModule,
  ],
})
export class ComponentOverviewModule {}
