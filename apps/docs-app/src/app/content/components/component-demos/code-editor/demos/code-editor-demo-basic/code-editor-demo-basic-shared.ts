import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MatLegacySelectModule as MatSelectModule } from '@angular/material/legacy-select';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyFormFieldModule as MatFormFieldModule } from '@angular/material/legacy-form-field';

import { CovalentHighlightModule } from '@covalent/highlight';
import { CodeEditorDemoBasicComponent } from './code-editor-demo-basic.component';
import { CovalentCodeEditorModule } from '@covalent/code-editor';

@NgModule({
  declarations: [CodeEditorDemoBasicComponent],
  imports: [
    /** Angular Modules */
    FormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    /** Covalent Modules */
    CovalentCodeEditorModule,
    CovalentHighlightModule,
  ],
  exports: [CodeEditorDemoBasicComponent],
})
export class CodeEditorDemoBasicSharedModule {}
