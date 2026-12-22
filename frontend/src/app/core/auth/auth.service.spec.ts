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

  it('faz POST em /api/v1/auth/login com e-mail e senha e guarda o usuário', () => {
    service.login({ email: 'diego@loja.com', password: 'segredo' }).subscribe();

    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'diego@loja.com', password: 'segredo' });
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('não guarda usuário quando o login falha', () => {
    service.login({ email: 'a@b.com', password: 'x' }).subscribe({ error: () => undefined });

    http.expectOne('/api/v1/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(service.currentUser()).toBeNull();
  });

  it('faz POST em /api/v1/auth/refresh e atualiza o usuário', () => {
    service.refresh().subscribe();

    const req = http.expectOne('/api/v1/auth/refresh');
    expect(req.request.method).toBe('POST');
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
  });

  it('faz POST em /api/v1/auth/logout e limpa o usuário', () => {
    service.me().subscribe();
    http.expectOne('/api/v1/auth/me').flush(admin);
    expect(service.isAuthenticated()).toBe(true);

    service.logout().subscribe();
    const req = http.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(service.currentUser()).toBeNull();
  });

  it('limpa o usuário mesmo se o logout falhar no servidor', () => {
    service.me().subscribe();
    http.expectOne('/api/v1/auth/me').flush(admin);

    service.logout().subscribe({ error: () => undefined });
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 500, statusText: 'Error' });

    expect(service.currentUser()).toBeNull();
  });

  it('faz GET em /api/v1/auth/me', () => {
    service.me().subscribe();

    const req = http.expectOne('/api/v1/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush(admin);

    expect(service.currentUser()).toEqual(admin);
  });

  it('restoreSession renova o token quando /me responde 401', () => {
    let resultado: AuthUser | undefined;
    service.restoreSession().subscribe((u) => (resultado = u));

    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/v1/auth/refresh').flush(admin);

    expect(resultado).toEqual(admin);
    expect(service.currentUser()).toEqual(admin);
  });

  it('restoreSession falha e limpa a sessão se o refresh também der 401', () => {
    let falhou = false;
    service.restoreSession().subscribe({ error: () => (falhou = true) });

    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    http
      .expectOne('/api/v1/auth/refresh')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(falhou).toBe(true);
    expect(service.currentUser()).toBeNull();
  });
});
