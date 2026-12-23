import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AcceptInvitation } from './accept-invitation';

describe('AcceptInvitation', () => {
  let fixture: ComponentFixture<AcceptInvitation>;
  let page: HTMLElement;
  let http: HttpTestingController;

  const open = async (fragment: string | null): Promise<void> => {
    TestBed.configureTestingModule({
      imports: [AcceptInvitation],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { fragment } } },
      ],
    });
    fixture = TestBed.createComponent(AcceptInvitation);
    page = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const fill = async (id: string, value: string): Promise<void> => {
    const field = page.querySelector<HTMLInputElement>(id)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const submitForm = async (): Promise<void> => {
    page.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  afterEach(() => http.verify());

  it('warns when the link has no token', async () => {
    await open(null);
    expect(page.textContent).toContain('Link incompleto');
  });

  it('does not submit when passwords do not match', async () => {
    await open('token=abc');
    await fill('#password', 'senha-segura');
    await fill('#confirmation', 'outra-senha');
    await submitForm();

    http.expectNone('/api/v1/invitations/accept');
    expect(page.textContent).toContain('As senhas não são iguais.');
  });

  it('submits the link token and the password', async () => {
    await open('token=abc');
    await fill('#password', 'senha-segura');
    await fill('#confirmation', 'senha-segura');
    await submitForm();

    const req = http.expectOne('/api/v1/invitations/accept');
    expect(req.request.body).toEqual({ token: 'abc', password: 'senha-segura', pin: null });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Senha definida');
  });
});
