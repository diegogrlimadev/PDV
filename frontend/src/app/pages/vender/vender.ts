import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

/** Tela provisória: confirma a sessão pelo backend até a tela de venda existir. */
@Component({
  selector: 'app-vender',
  imports: [RouterLink],
  template: `
    <main class="grid min-h-dvh place-items-center bg-fundo px-6 text-branco">
      @if (auth.currentUser(); as usuario) {
        <section class="max-w-md text-center">
          <h1 class="font-display text-4xl font-extrabold uppercase">Olá, {{ usuario.name }}.</h1>
          <p class="mt-3 text-sm text-branco/70">{{ usuario.email }} · {{ usuario.role }}</p>
          @if (usuario.role === 'ADMIN') {
            <a routerLink="/equipe" class="mt-6 block text-sm underline">Gerenciar equipe</a>
          }
          <button
            type="button"
            class="mt-8 min-h-12 rounded-xs border border-branco px-8 text-xs font-bold tracking-wide uppercase transition-colors hover:bg-branco hover:text-preto"
            (click)="sair()"
          >
            Sair
          </button>
        </section>
      } @else {
        <p class="text-sm text-branco/70" role="status">Verificando sessão…</p>
      }
    </main>
  `,
})
export class Vender implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    try {
      await firstValueFrom(this.auth.restoreSession());
    } catch {
      await this.router.navigateByUrl('/login');
    }
  }

  protected async sair(): Promise<void> {
    try {
      await firstValueFrom(this.auth.logout());
    } catch {
      // A sessão local já foi encerrada; o servidor expira o token sozinho.
    }
    await this.router.navigateByUrl('/login');
  }
}
