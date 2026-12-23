import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

export type LoginTab = 'pin' | 'credentials';

export const PIN_LENGTH = 4;

export function loginErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 401) {
      return 'E-mail ou senha incorretos.';
    }
    if (error.status === 0) {
      return 'Não foi possível conectar ao servidor. Verifique a conexão.';
    }
  }
  return 'Não foi possível entrar. Tente novamente.';
}

@Component({
  selector: 'app-login',
  imports: [FormField],
  templateUrl: './login.html',
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly registerName = 'Caixa 1';
  // Campanha de inauguração: troque estes textos quando ela terminar.
  protected readonly campaign = {
    title: 'Hoje começa a\u00a0nossa história.',
    subtitle: 'Inauguração da loja e do novo ponto de venda.',
  };
  protected readonly pinLength = PIN_LENGTH;
  protected readonly digitKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  // Provisório: a lista virá da API do backend quando a gestão de equipe existir.
  protected readonly operators = ['Marina Souza', 'Júlia Prado', 'Caio Lima'];

  protected readonly activeTab = signal<LoginTab>('pin');
  protected readonly pin = signal('');
  protected readonly pinComplete = computed(() => this.pin().length === PIN_LENGTH);
  protected readonly pinPositions = Array.from({ length: PIN_LENGTH }, (_, i) => i);

  protected readonly pinForm = form(signal({ operator: this.operators[0] }), (field) => {
    required(field.operator, { message: 'Escolha quem vai operar.' });
  });

  private readonly credentials = signal({ email: '', password: '' });
  protected readonly submitting = signal(false);
  protected readonly loginError = signal('');

  protected readonly credentialsForm = form(this.credentials, (field) => {
    required(field.email, { message: 'Informe o e-mail.' });
    email(field.email, { message: 'Informe um e-mail válido.' });
    maxLength(field.email, 100, { message: 'O e-mail deve ter até 100 caracteres.' });
    required(field.password, { message: 'Informe a senha.' });
    maxLength(field.password, 72, { message: 'A senha deve ter até 72 caracteres.' });
  });

  protected selectTab(tab: LoginTab): void {
    this.activeTab.set(tab);
    this.loginError.set('');
  }

  protected enterDigit(digit: string): void {
    if (this.pin().length < PIN_LENGTH) {
      this.pin.update((current) => current + digit);
    }
  }

  protected deleteDigit(): void {
    this.pin.update((current) => current.slice(0, -1));
  }

  protected clearPin(): void {
    this.pin.set('');
  }

  protected submitPin(event: Event): void {
    event.preventDefault();
    if (!this.pinComplete()) {
      return;
    }
    // O backend ainda não tem login por PIN. O PIN nunca é registrado em log.
  }

  protected submitCredentials(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    submit(this.credentialsForm, async () => {
      this.submitting.set(true);
      this.loginError.set('');
      const { email, password } = this.credentials();
      try {
        await firstValueFrom(this.auth.login({ email, password }));
        await this.router.navigateByUrl('/vender');
      } catch (error) {
        this.loginError.set(loginErrorMessage(error));
        // Limpa a senha sem marcar o campo como tocado, para não mostrar "Informe a senha" junto do erro
        this.credentialsForm.password().reset('');
      } finally {
        this.submitting.set(false);
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.activeTab() !== 'pin' || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      return;
    }
    if (/^[0-9]$/.test(event.key)) {
      this.enterDigit(event.key);
    } else if (event.key === 'Backspace') {
      this.deleteDigit();
    } else if (event.key === 'Escape') {
      this.clearPin();
    }
  }
}
