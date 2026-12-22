import { Component, computed, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';

export type AbaLogin = 'pin' | 'credenciais';

export const TAMANHO_PIN = 4;

export function saudacaoPara(hora: number): string {
  if (hora < 12) {
    return 'Bom dia.';
  }
  if (hora < 18) {
    return 'Boa tarde.';
  }
  return 'Boa noite.';
}

@Component({
  selector: 'app-login',
  imports: [FormField],
  templateUrl: './login.html',
  host: { '(document:keydown)': 'aoTeclar($event)' },
})
export class Login {
  protected readonly caixa = 'Caixa 1';
  protected readonly saudacao = saudacaoPara(new Date().getHours());
  protected readonly tamanhoPin = TAMANHO_PIN;
  protected readonly teclasNumericas = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  // Provisório: a lista virá da API do backend quando a gestão de equipe existir.
  protected readonly operadores = ['Marina Souza', 'Júlia Prado', 'Caio Lima'];

  protected readonly aba = signal<AbaLogin>('pin');
  protected readonly pin = signal('');
  protected readonly pinCompleto = computed(() => this.pin().length === TAMANHO_PIN);
  protected readonly posicoesPin = Array.from({ length: TAMANHO_PIN }, (_, i) => i);

  protected readonly pinForm = form(signal({ operador: this.operadores[0] }), (campo) => {
    required(campo.operador, { message: 'Escolha quem vai operar.' });
  });

  protected readonly credenciaisForm = form(signal({ email: '', senha: '' }), (campo) => {
    required(campo.email, { message: 'Informe o e-mail.' });
    email(campo.email, { message: 'Informe um e-mail válido.' });
    required(campo.senha, { message: 'Informe a senha.' });
  });

  protected selecionarAba(aba: AbaLogin): void {
    this.aba.set(aba);
  }

  protected digitar(digito: string): void {
    if (this.pin().length < TAMANHO_PIN) {
      this.pin.update((atual) => atual + digito);
    }
  }

  protected apagar(): void {
    this.pin.update((atual) => atual.slice(0, -1));
  }

  protected limpar(): void {
    this.pin.set('');
  }

  protected entrarComPin(evento: Event): void {
    evento.preventDefault();
    if (!this.pinCompleto()) {
      return;
    }
    // A autenticação será ligada à API do backend. O PIN nunca é registrado em log.
  }

  protected entrarComCredenciais(evento: Event): void {
    evento.preventDefault();
    submit(this.credenciaisForm, async () => {
      // A autenticação será ligada à API do backend.
    });
  }

  protected aoTeclar(evento: KeyboardEvent): void {
    if (this.aba() !== 'pin' || evento.ctrlKey || evento.metaKey || evento.altKey) {
      return;
    }
    const alvo = evento.target;
    if (alvo instanceof HTMLInputElement || alvo instanceof HTMLTextAreaElement) {
      return;
    }
    if (/^[0-9]$/.test(evento.key)) {
      this.digitar(evento.key);
    } else if (evento.key === 'Backspace') {
      this.apagar();
    } else if (evento.key === 'Escape') {
      this.limpar();
    }
  }
}
