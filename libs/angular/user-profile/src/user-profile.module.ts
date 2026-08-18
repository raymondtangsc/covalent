import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatLegacyMenuModule as MatMenuModule } from '@angular/material/legacy-menu';
import { MatIconModule } from '@angular/material/icon';
import { MatLegacyButtonModule as MatButtonModule } from '@angular/material/legacy-button';
import { MatLegacyListModule as MatListModule } from '@angular/material/legacy-list';

import { TdUserProfileMenuComponent } from './user-profile-menu/user-profile-menu.component';
import { TdUserProfileComponent } from './user-profile.component';
import { CovalentMenuModule } from '@covalent/core/menu';

@NgModule({
  declarations: [TdUserProfileComponent, TdUserProfileMenuComponent],
  imports: [
    CommonModule,
    MatMenuModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    CovalentMenuModule,
  ],
  providers: [],
  exports: [TdUserProfileComponent, TdUserProfileMenuComponent],
})
export class CovalentUserProfileModule {}
