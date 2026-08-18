import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { MatLegacyTabsModule as MatTabsModule } from '@angular/material/legacy-tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyCardModule as MatCardModule } from '@angular/material/legacy-card';

import { CovalentCommonModule } from '@covalent/core/common';
import { CovalentMessageModule } from '@covalent/core/message';

import {
  ComponentHeroComponent,
  ComponentHeroComponentDynamicComponent,
} from './component-hero/component-hero.component';
import { DetailsWrapperComponent } from './component-details-wrapper/content-details.component';

import { DocumentationToolsModule } from '../../../documentation-tools';

@NgModule({
  declarations: [
    DetailsWrapperComponent,
    ComponentHeroComponent,
    ComponentHeroComponentDynamicComponent,
  ],
  imports: [
    /** Angular Modules */
    CommonModule,
    RouterModule,
    /** Material Modules */
    MatIconModule,
    MatCardModule,
    MatTabsModule,
    /** Covalent Modules */
    CovalentCommonModule,
    CovalentMessageModule,
    DocumentationToolsModule,
  ],
  providers: [],
})
export class ComponentDetailsModule {}
