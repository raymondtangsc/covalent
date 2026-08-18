import { Injectable } from '@angular/core';
import { from, Observable, ReplaySubject } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

const GAPI_SCRIPT_URL = 'https://apis.google.com/js/platform.js';

const CLIENT_CONFIG: gapi.auth2.ClientConfig = {
  client_id: 'covalent-docs-app.apps.googleusercontent.com',
  scope: 'profile email',
};

/**
 * Wraps the third-party identity SDK used for single sign-on.
 *
 * The SDK is the plain browser `gapi` script; the Angular coupling that used to exist here
 * (`ng-gapi`, a View Engine build with no Ivy-compatible release) lived only in this file and
 * one `NgModule` import, so it was removed rather than worked around. See
 * `docs/angular-18-upgrade/15-to-16.md`.
 */
@Injectable({ providedIn: 'root' })
export class EnterpriseSsoService {
  private _auth?: Observable<gapi.auth2.GoogleAuthBase>;

  signIn(): Observable<string | undefined> {
    return this._getAuth().pipe(map((auth) => auth.currentUser.get().getId()));
  }

  isSignedIn(): Observable<boolean> {
    return this._getAuth().pipe(map((auth) => auth.isSignedIn.get()));
  }

  private _getAuth(): Observable<gapi.auth2.GoogleAuthBase> {
    if (!this._auth) {
      const auth = new ReplaySubject<gapi.auth2.GoogleAuthBase>(1);

      this._loadScript()
        .pipe(switchMap(() => this._initAuth2()))
        .subscribe({
          next: (instance) => auth.next(instance),
          error: (error) => auth.error(error),
        });

      this._auth = auth.asObservable();
    }

    return this._auth;
  }

  private _loadScript(): Observable<void> {
    return new Observable<void>((subscriber) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${GAPI_SCRIPT_URL}"]`
      );

      if (existing) {
        subscriber.next();
        subscriber.complete();
        return;
      }

      const script = document.createElement('script');
      script.src = GAPI_SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        subscriber.next();
        subscriber.complete();
      };
      script.onerror = () =>
        subscriber.error(new Error(`Failed to load ${GAPI_SCRIPT_URL}`));

      document.head.appendChild(script);
    });
  }

  private _initAuth2(): Observable<gapi.auth2.GoogleAuthBase> {
    return new Observable<void>((subscriber) => {
      gapi.load('auth2', () => {
        subscriber.next();
        subscriber.complete();
      });
    }).pipe(switchMap(() => from(gapi.auth2.init(CLIENT_CONFIG))));
  }
}
