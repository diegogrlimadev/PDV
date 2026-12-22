import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { AuthUser, LoginRequest } from './auth.models';

const AUTH_URL = '/api/v1/auth';

/**
 * Autenticação por cookies HttpOnly: o navegador guarda e envia os tokens.
 * O frontend nunca lê nem guarda access ou refresh token.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly user = signal<AuthUser | null>(null);

  readonly currentUser = this.user.asReadonly();
  readonly isAuthenticated = computed(() => this.user() !== null);

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${AUTH_URL}/login`, credentials)
      .pipe(tap((user) => this.user.set(user)));
  }

  refresh(): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${AUTH_URL}/refresh`, null)
      .pipe(tap((user) => this.user.set(user)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${AUTH_URL}/logout`, null).pipe(
      // A sessão local termina mesmo que o servidor falhe
      tap({ finalize: () => this.user.set(null) }),
    );
  }

  me(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${AUTH_URL}/me`).pipe(tap((user) => this.user.set(user)));
  }

  /** Recupera a sessão ao abrir o app: tenta /me e, se o token expirou, renova e tenta de novo. */
  restoreSession(): Observable<AuthUser> {
    return this.me().pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          return this.refresh().pipe(
            catchError((refreshError: unknown) => {
              this.user.set(null);
              return throwError(() => refreshError);
            }),
          );
        }
        return throwError(() => error);
      }),
    );
  }
}
