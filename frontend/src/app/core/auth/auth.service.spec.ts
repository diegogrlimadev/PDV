import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthUser } from './auth.models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const admin: AuthUser = { id: '1', name: 'Diego', email: 'diego@loja.com', role: 'ADMIN' };
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts email and password to /api/v1/auth/login and stores the user', () => {
    service.login({ email: 'diego@loja.com', password: 'segredo' }).subscribe();

    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'diego@loja.com', password: 'segredo' });
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('does not store the user when login fails', () => {
    service.login({ email: 'a@b.com', password: 'x' }).subscribe({ error: () => undefined });

    http.expectOne('/api/v1/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(service.currentUser()).toBeNull();
  });

  it('posts to /api/v1/auth/refresh and updates the user', () => {
    service.refresh().subscribe();

    const req = http.expectOne('/api/v1/auth/refresh');
    expect(req.request.method).toBe('POST');
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
  });

  it('posts to /api/v1/auth/logout and clears the user', () => {
    service.me().subscribe();
    http.expectOne('/api/v1/auth/me').flush(admin);
    expect(service.isAuthenticated()).toBe(true);

    service.logout().subscribe();
    const req = http.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(service.currentUser()).toBeNull();
  });

  it('clears the user even when the server logout fails', () => {
    service.me().subscribe();
    http.expectOne('/api/v1/auth/me').flush(admin);

    service.logout().subscribe({ error: () => undefined });
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 500, statusText: 'Error' });

    expect(service.currentUser()).toBeNull();
  });

  it('gets /api/v1/auth/me', () => {
    service.me().subscribe();

    const req = http.expectOne('/api/v1/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
  });

  it('restoreSession refreshes the token when /me returns 401', () => {
    let result: AuthUser | undefined;
    service.restoreSession().subscribe((u) => (result = u));

    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/v1/auth/refresh').flush(admin);

    expect(result).toEqual(admin);
    expect(service.currentUser()).toEqual(admin);
  });

  it('restoreSession fails and clears the session when refresh also returns 401', () => {
    let failed = false;
    service.restoreSession().subscribe({ error: () => (failed = true) });

    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    http
      .expectOne('/api/v1/auth/refresh')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(service.currentUser()).toBeNull();
  });
});
