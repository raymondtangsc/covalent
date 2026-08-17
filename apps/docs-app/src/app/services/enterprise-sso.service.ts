import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { GoogleAuthService } from 'ng-gapi';

/**
 * Wraps the third-party identity SDK used for single sign-on.
 *
 * `ng-gapi` is a View Engine (pre-Ivy) package whose last release predates Angular 9.
 * It stands in for a vendor-supplied authentication SDK: consumed through a thin
 * wrapper, no published Angular peer range, and no newer release to upgrade to.
 */
@Injectable({ providedIn: 'root' })
export class EnterpriseSsoService {
  constructor(private _googleAuth: GoogleAuthService) {}

  signIn(): Observable<string | undefined> {
    return this._googleAuth
      .getAuth()
      .pipe(
        map((auth: gapi.auth2.GoogleAuth) => auth.currentUser.get().getId())
      );
  }

  isSignedIn(): Observable<boolean> {
    return this._googleAuth
      .getAuth()
      .pipe(map((auth: gapi.auth2.GoogleAuth) => auth.isSignedIn.get()));
  }
}
