import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login, loginErrorMessage } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let page: HTMLElement;

  const keyButton = (text: string): HTMLButtonElement => {
    const buttons = Array.from(page.querySelectorAll<HTMLButtonElement>('button[type="button"]'));
    const button = buttons.find((b) => b.textContent?.trim() === text);
    if (!button) {
      throw new Error(`Botão "${text}" não encontrado`);
    }
    return button;
  };

  const submitButton = (): HTMLButtonElement =>
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  const enterDigit = async (digits: string): Promise<void> => {
    for (const digit of digits) {
      keyButton(digit).click();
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
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('announces the store and system launch', () => {
    expect(page.querySelector('h1')?.textContent?.trim()).toBe(
      'Hoje começa a\u00a0nossa história.',
    );
    expect(page.querySelector('h1 + p')?.textContent).toContain(
      'Inauguração da loja e do novo ponto de venda.',
    );
  });

  it('opens on the PIN tab with the submit button disabled', () => {
    expect(page.querySelector('h2')?.textContent).toContain('Entrar no Caixa 1');
    expect(submitButton().disabled).toBe(true);
    expect(submitButton().textContent).toContain('Digite os 4 números do PIN');
  });

  it('enables submit only after all 4 PIN digits', async () => {
    await enterDigit('123');
    expect(submitButton().disabled).toBe(true);

    await enterDigit('4');
    expect(submitButton().disabled).toBe(false);
    expect(submitButton().textContent?.trim()).toBe('Entrar');
  });

  it('does not accept more than 4 digits', async () => {
    await enterDigit('123456');
    const filled = page.querySelectorAll('span.bg-ink');
    expect(filled.length).toBe(4);
  });

  it('deletes the last digit and clears all digits', async () => {
    await enterDigit('123');
    keyButton('Apagar').click();
    fixture.detectChanges();
    expect(page.querySelectorAll('span.bg-ink').length).toBe(2);

    keyButton('Limpar').click();
    fixture.detectChanges();
    expect(page.querySelectorAll('span.bg-ink').length).toBe(0);
  });

  it('accepts the PIN typed on a physical keyboard', async () => {
    for (const key of ['1', '2', '3', '4']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    fixture.detectChanges();
    await fixture.whenStable();
    expect(submitButton().disabled).toBe(false);
  });

  it('shows email and password after switching tabs and reports empty fields', async () => {
    const tabs = page.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(page.querySelector('#email')).not.toBeNull();
    expect(page.querySelector('#password')).not.toBeNull();
    expect(page.querySelector('#operator')).toBeNull();

    page.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Informe o e-mail.');
    expect(page.textContent).toContain('Informe a senha.');
  });
});

describe('Login with email and password', () => {
  let fixture: ComponentFixture<Login>;
  let page: HTMLElement;
  let http: HttpTestingController;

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

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(Login);
    page = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    page.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    await fill('#email', 'diego@loja.com');
    await fill('#password', 'segredo');
  });

  afterEach(() => http.verify());

  it('posts email and password to /api/v1/auth/login and navigates to the sell page', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    await submitForm();
    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'diego@loja.com', password: 'segredo' });
    req.flush({ id: '1', name: 'Diego', email: 'diego@loja.com', role: 'ADMIN' });
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/vender');
  });

  it('shows an error and clears the password when credentials are wrong', async () => {
    await submitForm();
    http.expectOne('/api/v1/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'E-mail ou senha incorretos.',
    );
    expect(page.querySelector<HTMLInputElement>('#password')!.value).toBe('');
  });
});

describe('loginErrorMessage', () => {
  it('maps the most common errors', () => {
    expect(loginErrorMessage(new HttpErrorResponse({ status: 401 }))).toContain('incorretos');
    expect(loginErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('conectar');
    expect(loginErrorMessage(new Error('x'))).toContain('Tente novamente');
  });
});
