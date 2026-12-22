import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login, mensagemDeErroDeLogin, saudacaoPara } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let pagina: HTMLElement;

  const botaoTecla = (texto: string): HTMLButtonElement => {
    const botoes = Array.from(pagina.querySelectorAll<HTMLButtonElement>('button[type="button"]'));
    const botao = botoes.find((b) => b.textContent?.trim() === texto);
    if (!botao) {
      throw new Error(`Botão "${texto}" não encontrado`);
    }
    return botao;
  };

  const botaoEntrar = (): HTMLButtonElement =>
    pagina.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  const digitar = async (digitos: string): Promise<void> => {
    for (const digito of digitos) {
      botaoTecla(digito).click();
    }
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Login);
    pagina = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('abre na aba do PIN com o botão de entrada bloqueado', () => {
    expect(pagina.querySelector('h2')?.textContent).toContain('Entrar no Caixa 1');
    expect(botaoEntrar().disabled).toBe(true);
    expect(botaoEntrar().textContent).toContain('Digite os 4 números do PIN');
  });

  it('libera a entrada só com os 4 dígitos do PIN', async () => {
    await digitar('123');
    expect(botaoEntrar().disabled).toBe(true);

    await digitar('4');
    expect(botaoEntrar().disabled).toBe(false);
    expect(botaoEntrar().textContent?.trim()).toBe('Entrar');
  });

  it('não aceita mais de 4 dígitos', async () => {
    await digitar('123456');
    const preenchidos = pagina.querySelectorAll('span.bg-preto');
    expect(preenchidos.length).toBe(4);
  });

  it('apaga o último dígito e limpa tudo', async () => {
    await digitar('123');
    botaoTecla('Apagar').click();
    fixture.detectChanges();
    expect(pagina.querySelectorAll('span.bg-preto').length).toBe(2);

    botaoTecla('Limpar').click();
    fixture.detectChanges();
    expect(pagina.querySelectorAll('span.bg-preto').length).toBe(0);
  });

  it('aceita o PIN digitado no teclado físico', async () => {
    for (const tecla of ['1', '2', '3', '4']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: tecla }));
    }
    fixture.detectChanges();
    await fixture.whenStable();
    expect(botaoEntrar().disabled).toBe(false);
  });

  it('mostra e-mail e senha ao trocar de aba e avisa campos vazios', async () => {
    const abas = pagina.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    abas[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(pagina.querySelector('#email')).not.toBeNull();
    expect(pagina.querySelector('#senha')).not.toBeNull();
    expect(pagina.querySelector('#operador')).toBeNull();

    pagina.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pagina.textContent).toContain('Informe o e-mail.');
    expect(pagina.textContent).toContain('Informe a senha.');
  });
});

describe('Login com e-mail e senha', () => {
  let fixture: ComponentFixture<Login>;
  let pagina: HTMLElement;
  let http: HttpTestingController;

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

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Login);
    pagina = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    pagina.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    await preencher('#email', 'diego@loja.com');
    await preencher('#senha', 'segredo');
  });

  afterEach(() => http.verify());

  it('envia e-mail e senha para POST /api/v1/auth/login e vai para a tela de venda', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    await enviar();
    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'diego@loja.com', password: 'segredo' });
    req.flush({ id: '1', name: 'Diego', email: 'diego@loja.com', role: 'ADMIN' });
    await fixture.whenStable();

    expect(navegar).toHaveBeenCalledWith('/vender');
  });

  it('mostra erro e limpa a senha quando as credenciais estão erradas', async () => {
    await enviar();
    http
      .expectOne('/api/v1/auth/login')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(pagina.querySelector('[role="alert"]')?.textContent).toContain(
      'E-mail ou senha incorretos.',
    );
    expect(pagina.querySelector<HTMLInputElement>('#senha')!.value).toBe('');
  });
});

describe('mensagemDeErroDeLogin', () => {
  it('traduz os erros mais comuns', () => {
    expect(mensagemDeErroDeLogin(new HttpErrorResponse({ status: 401 }))).toContain('incorretos');
    expect(mensagemDeErroDeLogin(new HttpErrorResponse({ status: 0 }))).toContain('conectar');
    expect(mensagemDeErroDeLogin(new Error('x'))).toContain('Tente novamente');
  });
});

describe('saudacaoPara', () => {
  it('muda conforme a hora do dia', () => {
    expect(saudacaoPara(9)).toBe('Bom dia.');
    expect(saudacaoPara(14)).toBe('Boa tarde.');
    expect(saudacaoPara(20)).toBe('Boa noite.');
  });
});
