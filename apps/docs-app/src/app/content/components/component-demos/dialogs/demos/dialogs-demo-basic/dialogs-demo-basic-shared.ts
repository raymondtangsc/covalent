import { NgModule } from '@angular/core';
import { CovalentDialogsModule } from '@covalent/core/dialogs';
import { DialogsDemoBasicComponent } from './dialogs-demo-basic.component';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';

@NgModule({
  declarations: [DialogsDemoBasicComponent],
  imports: [
    /** Covalent Modules */
    CovalentDialogsModule,
    MatButtonModule,
  ],
  exports: [DialogsDemoBasicComponent],
})
export class DialogsDemoBasicSharedModule {}
