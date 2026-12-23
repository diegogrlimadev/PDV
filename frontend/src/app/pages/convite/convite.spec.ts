import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Convite } from './convite';

describe('Convite', () => {
  let fixture: ComponentFixture<Convite>;
  let pagina: HTMLElement;
  let http: HttpTestingController;

  const abrir = async (fragment: string | null): Promise<void> => {
    TestBed.configureTestingModule({
      imports: [Convite],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { fragment } } },
      ],
    });
    fixture = TestBed.createComponent(Convite);
    pagina = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const preencher = async (id: string, valor: string): Promise<void> => {
    const campo = pagina.querySelector<HTMLInputElement>(id)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const enviar = async (): Promise<void> => {
    pagina.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  afterEach(() => http.verify());

  it('avisa quando o link não traz o token', async () => {
    await abrir(null);
    expect(pagina.textContent).toContain('Link incompleto');
  });

  it('não envia quando as senhas são diferentes', async () => {
    await abrir('token=abc');
    await preencher('#senha', 'senha-segura');
    await preencher('#confirmacao', 'outra-senha');
    await enviar();

    http.expectNone('/api/v1/invitations/accept');
    expect(pagina.textContent).toContain('As senhas não são iguais.');
  });

  it('envia o token do link e a senha', async () => {
    await abrir('token=abc');
    await preencher('#senha', 'senha-segura');
    await preencher('#confirmacao', 'senha-segura');
    await enviar();

    const req = http.expectOne('/api/v1/invitations/accept');
    expect(req.request.body).toEqual({ token: 'abc', password: 'senha-segura', pin: null });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pagina.textContent).toContain('Senha definida');
  });
});
