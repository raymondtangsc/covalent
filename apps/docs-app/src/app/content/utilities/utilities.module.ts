import { NgModule } from '@angular/core';

import { ComponentOverviewModule } from '../../components/shared/component-overview/component-overview.module';
import { utilitiesRoutes } from './utilities.routes';
import { MatLegacyCardModule as MatCardModule } from '@angular/material/legacy-card';
import { AnimationsComponent } from './utilities-demos/animations/animations.component';
import { MatDividerModule } from '@angular/material/divider';
import { DocumentationToolsModule } from '../../documentation-tools';
import { CovalentHighlightModule } from '@covalent/highlight';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { PipesComponent } from './utilities-demos/pipes/pipes.component';
import { FunctionsDemoComponent } from './utilities-demos/functions/functions.component';
import { MatLegacyTabsModule as MatTabsModule } from '@angular/material/legacy-tabs';
import { MatLegacyFormFieldModule as MatFormFieldModule } from '@angular/material/legacy-form-field';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatLegacyInputModule as MatInputModule } from '@angular/material/legacy-input';
import { UtilityStylesComponent } from './utilities-demos/utility-styles/utility-styles.component';
import { DirectivesComponent } from './utilities-demos/directives/directives.component';
import { CovalentCommonModule } from '@covalent/core/common';
import { CovalentMessageModule } from '@covalent/core/message';

@NgModule({
  declarations: [
    AnimationsComponent,
    PipesComponent,
    FunctionsDemoComponent,
    DirectivesComponent,
    UtilityStylesComponent,
  ],
  imports: [
    utilitiesRoutes,
    // Angular
    FormsModule,
    CommonModule,
    // Angular Material
    MatCardModule,
    MatDividerModule,
    MatInputModule,
    MatTabsModule,
    MatIconModule,
    MatFormFieldModule,
    MatListModule,
    MatButtonModule,
    // Covalent
    CovalentHighlightModule,
    CovalentCommonModule,
    ComponentOverviewModule,
    CovalentCommonModule,
    CovalentMessageModule,
    // Documentation
    DocumentationToolsModule,
  ],
})
export class UtilitiesModule {}
