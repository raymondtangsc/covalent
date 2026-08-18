import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { MatLegacyCardModule as MatCardModule } from '@angular/material/legacy-card';
import { MatDividerModule } from '@angular/material/divider';
import { MatLegacyTabsModule as MatTabsModule } from '@angular/material/legacy-tabs';

import { ComponentDetailsModule } from '../../../../components/shared/component-details/component-details.module';
import { CovalentFlavoredMarkdownModule } from '@covalent/flavored-markdown';
import { CovalentHighlightModule } from '@covalent/highlight';
import { setComponentRoutes } from '../../../../content/components/components';
import { FlavoredMarkdownDemoComponent } from './flavored-markdown.component';

const routes: Routes = setComponentRoutes({
  overviewDemoComponent: FlavoredMarkdownDemoComponent,
  id: 'flavored-markdown',
});

@NgModule({
  declarations: [FlavoredMarkdownDemoComponent],
  imports: [
    CommonModule,
    // Material
    MatCardModule,
    MatDividerModule,
    MatTabsModule,
    ComponentDetailsModule,
    // Covalent
    CovalentFlavoredMarkdownModule,
    CovalentHighlightModule,
    // Docs
    // Routes
    RouterModule.forChild(routes),
  ],
  exports: [],
  providers: [],
})
export class FlavoredMarkdownDemoModule {}
