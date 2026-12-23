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
  selector: 'app-accept-invitation',
  imports: [FormField, RouterLink],
  templateUrl: './accept-invitation.html',
})
export class AcceptInvitation {
  private readonly users = inject(UsersService);

  protected readonly token: string;
  protected readonly completed = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');

  private readonly formData = signal({ password: '', confirmation: '', pin: '' });
  protected readonly invitationForm = form(this.formData, (field) => {
    required(field.password, { message: 'Crie uma senha.' });
    minLength(field.password, 8, { message: 'A senha deve ter pelo menos 8 caracteres.' });
    maxLength(field.password, 72, { message: 'A senha deve ter até 72 caracteres.' });
    required(field.confirmation, { message: 'Repita a senha.' });
    validate(field.confirmation, ({ value, valueOf }) =>
      value() === valueOf(field.password)
        ? null
        : { kind: 'passwordMismatch', message: 'As senhas não são iguais.' },
    );
    pattern(field.pin, /^\d{4}$/, { message: 'O PIN deve ter 4 números.' });
  });

  constructor() {
    const fragment = inject(ActivatedRoute).snapshot.fragment;
    this.token = new URLSearchParams(fragment ?? '').get('token') ?? '';
    // Tira o token da barra de endereço e do histórico do computador
    if (this.token) {
      inject(Location).replaceState('/convite');
    }
  }

  protected submitForm(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    submit(this.invitationForm, async () => {
      this.submitting.set(true);
      this.error.set('');
      const { password, pin } = this.formData();
      try {
        await firstValueFrom(
          this.users.acceptInvitation({ token: this.token, password, pin: pin || null }),
        );
        this.completed.set(true);
      } catch (error) {
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 400
            ? 'Convite inválido ou expirado. Peça um novo link ao administrador.'
            : 'Não foi possível salvar. Tente novamente.',
        );
      } finally {
        this.submitting.set(false);
      }
    });
  }
}
