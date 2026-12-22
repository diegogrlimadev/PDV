import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login, saudacaoPara } from './login';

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
    await TestBed.configureTestingModule({ imports: [Login] }).compileComponents();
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

describe('saudacaoPara', () => {
  it('muda conforme a hora do dia', () => {
    expect(saudacaoPara(9)).toBe('Bom dia.');
    expect(saudacaoPara(14)).toBe('Boa tarde.');
    expect(saudacaoPara(20)).toBe('Boa noite.');
  });
});
