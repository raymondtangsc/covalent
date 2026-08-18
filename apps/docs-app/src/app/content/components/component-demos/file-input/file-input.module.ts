import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { MatLegacyCardModule as MatCardModule } from '@angular/material/legacy-card';
import { MatDividerModule } from '@angular/material/divider';
import { MatLegacyFormFieldModule as MatFormFieldModule } from '@angular/material/legacy-form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyInputModule as MatInputModule } from '@angular/material/legacy-input';
import { MatLegacyTabsModule as MatTabsModule } from '@angular/material/legacy-tabs';

import { ComponentDetailsModule } from '../../../../components/shared/component-details/component-details.module';
import { CovalentFileModule } from '@covalent/core/file';
import { CovalentHighlightModule } from '@covalent/highlight';
import { setComponentRoutes } from '../../../../content/components/components';
import { FileInputDemoComponent } from './file-input.component';

const routes: Routes = setComponentRoutes({
  overviewDemoComponent: FileInputDemoComponent,
  id: 'file-input',
});

@NgModule({
  declarations: [FileInputDemoComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    // Material
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTabsModule,
    ComponentDetailsModule,
    // Covalent
    CovalentFileModule,
    CovalentHighlightModule,
    // Docs
    // Routes
    RouterModule.forChild(routes),
  ],
  exports: [],
  providers: [],
})
export class FileInputDemoModule {}
