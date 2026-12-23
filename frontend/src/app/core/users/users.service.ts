import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { Role } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  invitationPending: boolean;
}

export interface InvitationResponse {
  user: UserSummary;
  invitationUrl: string;
  expiresAt: string;
}

export interface InviteUserRequest {
  name: string;
  email: string;
  role: Role;
}

export interface AcceptInvitationRequest {
  token: string;
  password: string;
  pin: string | null;
}

const USERS_URL = '/api/v1/users';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  list(): Observable<UserSummary[]> {
    return this.withSession(this.http.get<UserSummary[]>(USERS_URL));
  }

  invite(request: InviteUserRequest): Observable<InvitationResponse> {
    return this.withSession(this.http.post<InvitationResponse>(USERS_URL, request));
  }

  resendInvitation(userId: string): Observable<InvitationResponse> {
    return this.withSession(
      this.http.post<InvitationResponse>(`${USERS_URL}/${userId}/invitations`, null),
    );
  }

  /** Não exige sessão: quem aceita o convite ainda não tem senha. */
  acceptInvitation(request: AcceptInvitationRequest): Observable<void> {
    return this.http.post<void>('/api/v1/invitations/accept', request);
  }

  /** O access token dura pouco: num 401, renova a sessão e repete a chamada uma vez. */
  private withSession<T>(request: Observable<T>): Observable<T> {
    return request.pipe(
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 401
          ? this.auth.refresh().pipe(switchMap(() => request))
          : throwError(() => error),
      ),
    );
  }
}
