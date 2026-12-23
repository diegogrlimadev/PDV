import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  minLength,
  pattern,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UsersService } from '../../core/users/users.service';

@Component({
  selector: 'app-convite',
  imports: [FormField, RouterLink],
  templateUrl: './convite.html',
})
export class Convite {
  private readonly users = inject(UsersService);

  protected readonly token: string;
  protected readonly concluido = signal(false);
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');

  private readonly dados = signal({ senha: '', confirmacao: '', pin: '' });
  protected readonly conviteForm = form(this.dados, (campo) => {
    required(campo.senha, { message: 'Crie uma senha.' });
    minLength(campo.senha, 8, { message: 'A senha deve ter pelo menos 8 caracteres.' });
    maxLength(campo.senha, 72, { message: 'A senha deve ter até 72 caracteres.' });
    required(campo.confirmacao, { message: 'Repita a senha.' });
    validate(campo.confirmacao, ({ value, valueOf }) =>
      value() === valueOf(campo.senha)
        ? null
        : { kind: 'senhasDiferentes', message: 'As senhas não são iguais.' },
    );
    pattern(campo.pin, /^\d{4}$/, { message: 'O PIN deve ter 4 números.' });
  });

  constructor() {
    const fragmento = inject(ActivatedRoute).snapshot.fragment;
    this.token = new URLSearchParams(fragmento ?? '').get('token') ?? '';
    // Tira o token da barra de endereço e do histórico do computador
    if (this.token) {
      inject(Location).replaceState('/convite');
    }
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) {
      return;
    }
    submit(this.conviteForm, async () => {
      this.enviando.set(true);
      this.erro.set('');
      const { senha, pin } = this.dados();
      try {
        await firstValueFrom(
          this.users.acceptInvitation({ token: this.token, password: senha, pin: pin || null }),
        );
        this.concluido.set(true);
      } catch (erro) {
        this.erro.set(
          erro instanceof HttpErrorResponse && erro.status === 400
            ? 'Convite inválido ou expirado. Peça um novo link ao administrador.'
            : 'Não foi possível salvar. Tente novamente.',
        );
      } finally {
        this.enviando.set(false);
      }
    });
  }
}
