import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

export type AbaLogin = 'pin' | 'credenciais';

export const TAMANHO_PIN = 4;

export function mensagemDeErroDeLogin(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 401) {
      return 'E-mail ou senha incorretos.';
    }
    if (erro.status === 0) {
      return 'Não foi possível conectar ao servidor. Verifique a conexão.';
    }
  }
  return 'Não foi possível entrar. Tente novamente.';
}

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
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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

  private readonly credenciais = signal({ email: '', senha: '' });
  protected readonly enviando = signal(false);
  protected readonly erroLogin = signal('');

  protected readonly credenciaisForm = form(this.credenciais, (campo) => {
    required(campo.email, { message: 'Informe o e-mail.' });
    email(campo.email, { message: 'Informe um e-mail válido.' });
    maxLength(campo.email, 100, { message: 'O e-mail deve ter até 100 caracteres.' });
    required(campo.senha, { message: 'Informe a senha.' });
    maxLength(campo.senha, 72, { message: 'A senha deve ter até 72 caracteres.' });
  });

  protected selecionarAba(aba: AbaLogin): void {
    this.aba.set(aba);
    this.erroLogin.set('');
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
    // O backend ainda não tem login por PIN. O PIN nunca é registrado em log.
  }

  protected entrarComCredenciais(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) {
      return;
    }
    submit(this.credenciaisForm, async () => {
      this.enviando.set(true);
      this.erroLogin.set('');
      const { email, senha } = this.credenciais();
      try {
        await firstValueFrom(this.auth.login({ email, password: senha }));
        await this.router.navigateByUrl('/vender');
      } catch (erro) {
        this.erroLogin.set(mensagemDeErroDeLogin(erro));
        // Limpa a senha sem marcar o campo como tocado, para não mostrar "Informe a senha" junto do erro
        this.credenciaisForm.senha().reset('');
      } finally {
        this.enviando.set(false);
      }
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
