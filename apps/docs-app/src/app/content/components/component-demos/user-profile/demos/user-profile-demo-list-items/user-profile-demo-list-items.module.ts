import { NgModule } from '@angular/core';
import { CovalentUserProfileModule } from '@covalent/core/user-profile';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { MatDividerModule } from '@angular/material/divider';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';
import { MatIconModule } from '@angular/material/icon';

import { UserProfileDemoListItemsComponent } from './user-profile-demo-list-items.component';

@NgModule({
  declarations: [UserProfileDemoListItemsComponent],
  imports: [
    // Material
    MatButtonModule,
    MatListModule,
    MatIconModule,
    MatDividerModule,
    CovalentUserProfileModule,
  ],
  exports: [UserProfileDemoListItemsComponent],
})
export class UserProfileDemoListItemsSharedModule {}
