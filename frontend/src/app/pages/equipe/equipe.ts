import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Role } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { InvitationResponse, UserSummary, UsersService } from '../../core/users/users.service';

export const NOMES_DOS_PERFIS: Record<Role, string> = {
  OPERATOR: 'Operador',
  MANAGER: 'Gerente',
  ADMIN: 'Administrador',
};

@Component({
  selector: 'app-equipe',
  imports: [FormField, RouterLink, DatePipe],
  templateUrl: './equipe.html',
})
export class Equipe implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly users = inject(UsersService);
  private readonly router = inject(Router);

  protected readonly nomesDosPerfis = NOMES_DOS_PERFIS;
  protected readonly perfis = Object.keys(NOMES_DOS_PERFIS) as Role[];

  protected readonly pessoas = signal<UserSummary[]>([]);
  protected readonly convite = signal<InvitationResponse | null>(null);
  protected readonly copiado = signal(false);
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');

  private readonly novo = signal({ nome: '', email: '', perfil: 'OPERATOR' as Role });
  protected readonly novoForm = form(this.novo, (campo) => {
    required(campo.nome, { message: 'Informe o nome.' });
    required(campo.email, { message: 'Informe o e-mail.' });
    email(campo.email, { message: 'Informe um e-mail válido.' });
  });

  async ngOnInit(): Promise<void> {
    try {
      const usuario = await firstValueFrom(this.auth.restoreSession());
      // Só esconde a tela: quem barra o acesso de fato é o backend
      if (usuario.role !== 'ADMIN') {
        await this.router.navigateByUrl('/vender');
        return;
      }
    } catch {
      await this.router.navigateByUrl('/login');
      return;
    }
    await this.carregar();
  }

  protected convidar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) {
      return;
    }
    submit(this.novoForm, async () => {
      const { nome, email, perfil } = this.novo();
      const criado = await this.gerarLink(() =>
        firstValueFrom(this.users.invite({ name: nome, email, role: perfil })),
      );
      if (criado) {
        this.novoForm().reset({ nome: '', email: '', perfil: 'OPERATOR' });
      }
    });
  }

  protected async novoLink(pessoa: UserSummary): Promise<void> {
    if (!this.enviando()) {
      await this.gerarLink(() => firstValueFrom(this.users.resendInvitation(pessoa.id)));
    }
  }

  protected async copiar(campo: HTMLInputElement): Promise<void> {
    campo.select();
    try {
      await navigator.clipboard.writeText(campo.value);
      this.copiado.set(true);
    } catch {
      // Sem HTTPS o navegador pode negar o acesso; o link fica selecionado para copiar à mão
      this.copiado.set(false);
    }
  }

  private async gerarLink(chamada: () => Promise<InvitationResponse>): Promise<boolean> {
    this.enviando.set(true);
    this.erro.set('');
    this.convite.set(null);
    this.copiado.set(false);
    try {
      this.convite.set(await chamada());
      await this.carregar();
      return true;
    } catch (erro) {
      this.erro.set(mensagem(erro, 'Não foi possível gerar o convite.'));
      return false;
    } finally {
      this.enviando.set(false);
    }
  }

  private async carregar(): Promise<void> {
    try {
      this.pessoas.set(await firstValueFrom(this.users.list()));
    } catch (erro) {
      this.erro.set(mensagem(erro, 'Não foi possível carregar a equipe.'));
    }
  }
}

/** O backend descreve o problema em `detail` (ProblemDetail). */
function mensagem(erro: unknown, padrao: string): string {
  return erro instanceof HttpErrorResponse && typeof erro.error?.detail === 'string'
    ? erro.error.detail
    : padrao;
}
