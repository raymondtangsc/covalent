import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatLegacyProgressBarModule as MatProgressBarModule } from '@angular/material/legacy-progress-bar';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { MatLegacyTableModule as MatTableModule } from '@angular/material/legacy-table';
import { MatSortModule } from '@angular/material/sort';
import { MatLegacyCheckboxModule as MatCheckboxModule } from '@angular/material/legacy-checkbox';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { CovalentHighlightModule } from '@covalent/highlight';

import { CovalentMarkdownModule } from '@covalent/markdown';
import { TdFlavoredListComponent } from './cfm-list/cfm-list.component';
import {
  TdFlavoredMarkdownComponent,
  TdFlavoredMarkdownContainerDirective,
  TdFlavoredMarkdownButtonComponent,
  TdFlavoredMarkdownTableComponent,
} from './flavored-markdown.component';
import { TdFlavoredMarkdownLoaderComponent } from './flavored-markdown-loader/flavored-markdown-loader.component';

@NgModule({
  imports: [
    CommonModule,
    MatCheckboxModule,
    MatListModule,
    MatProgressBarModule,
    CovalentHighlightModule,
    CovalentMarkdownModule,
    MatButtonModule,
    MatTableModule,
    MatSortModule,
  ],
  declarations: [
    TdFlavoredListComponent,
    TdFlavoredMarkdownComponent,
    TdFlavoredMarkdownContainerDirective,
    TdFlavoredMarkdownLoaderComponent,
    TdFlavoredMarkdownButtonComponent,
    TdFlavoredMarkdownTableComponent,
  ],
  exports: [TdFlavoredMarkdownComponent, TdFlavoredMarkdownLoaderComponent],
})
export class CovalentFlavoredMarkdownModule {}
