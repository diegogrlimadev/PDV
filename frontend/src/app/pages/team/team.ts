import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Role } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { InvitationResponse, UserSummary, UsersService } from '../../core/users/users.service';

export const ROLE_LABELS: Record<Role, string> = {
  OPERATOR: 'Operador',
  MANAGER: 'Gerente',
  ADMIN: 'Administrador',
};

@Component({
  selector: 'app-team',
  imports: [FormField, RouterLink, DatePipe],
  templateUrl: './team.html',
})
export class Team implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly users = inject(UsersService);
  private readonly router = inject(Router);

  protected readonly roleLabels = ROLE_LABELS;
  protected readonly roles = Object.keys(ROLE_LABELS) as Role[];

  protected readonly members = signal<UserSummary[]>([]);
  protected readonly invitation = signal<InvitationResponse | null>(null);
  protected readonly copied = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');

  private readonly newMember = signal({ name: '', email: '', role: 'OPERATOR' as Role });
  protected readonly inviteForm = form(this.newMember, (field) => {
    required(field.name, { message: 'Informe o nome.' });
    required(field.email, { message: 'Informe o e-mail.' });
    email(field.email, { message: 'Informe um e-mail válido.' });
  });

  async ngOnInit(): Promise<void> {
    try {
      const user = await firstValueFrom(this.auth.restoreSession());
      // Só esconde a tela: quem barra o acesso de fato é o backend
      if (user.role !== 'ADMIN') {
        await this.router.navigateByUrl('/vender');
        return;
      }
    } catch {
      await this.router.navigateByUrl('/login');
      return;
    }
    await this.loadMembers();
  }

  protected invite(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    submit(this.inviteForm, async () => {
      const { name, email, role } = this.newMember();
      const created = await this.generateLink(() =>
        firstValueFrom(this.users.invite({ name, email, role })),
      );
      if (created) {
        this.inviteForm().reset({ name: '', email: '', role: 'OPERATOR' });
      }
    });
  }

  protected async resendLink(member: UserSummary): Promise<void> {
    if (!this.submitting()) {
      await this.generateLink(() => firstValueFrom(this.users.resendInvitation(member.id)));
    }
  }

  protected async copyLink(field: HTMLInputElement): Promise<void> {
    field.select();
    try {
      await navigator.clipboard.writeText(field.value);
      this.copied.set(true);
    } catch {
      // Sem HTTPS o navegador pode negar o acesso; o link fica selecionado para copiar à mão
      this.copied.set(false);
    }
  }

  private async generateLink(request: () => Promise<InvitationResponse>): Promise<boolean> {
    this.submitting.set(true);
    this.error.set('');
    this.invitation.set(null);
    this.copied.set(false);
    try {
      this.invitation.set(await request());
      await this.loadMembers();
      return true;
    } catch (error) {
      this.error.set(errorMessage(error, 'Não foi possível gerar o convite.'));
      return false;
    } finally {
      this.submitting.set(false);
    }
  }

  private async loadMembers(): Promise<void> {
    try {
      this.members.set(await firstValueFrom(this.users.list()));
    } catch (error) {
      this.error.set(errorMessage(error, 'Não foi possível carregar a equipe.'));
    }
  }
}

/** O backend descreve o problema em `detail` (ProblemDetail). */
function errorMessage(error: unknown, fallback: string): string {
  return error instanceof HttpErrorResponse && typeof error.error?.detail === 'string'
    ? error.error.detail
    : fallback;
}
