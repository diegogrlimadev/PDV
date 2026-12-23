import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

/** Tela provisória: confirma a sessão pelo backend até a tela de venda existir. */
@Component({
  selector: 'app-sell',
  imports: [RouterLink],
  template: `
    <main class="grid min-h-dvh place-items-center bg-backdrop px-6 text-white">
      @if (auth.currentUser(); as user) {
        <section class="max-w-md text-center">
          <h1 class="font-display text-4xl font-extrabold uppercase">Olá, {{ user.name }}.</h1>
          <p class="mt-3 text-sm text-white/70">{{ user.email }} · {{ user.role }}</p>
          @if (user.role === 'ADMIN') {
            <a routerLink="/equipe" class="mt-6 block text-sm underline">Gerenciar equipe</a>
          }
          <button
            type="button"
            class="mt-8 min-h-12 rounded-xs border border-white px-8 text-xs font-bold tracking-wide uppercase transition-colors hover:bg-white hover:text-ink"
            (click)="signOut()"
          >
            Sair
          </button>
        </section>
      } @else {
        <p class="text-sm text-white/70" role="status">Verificando sessão…</p>
      }
    </main>
  `,
})
export class Sell implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    try {
      await firstValueFrom(this.auth.restoreSession());
    } catch {
      await this.router.navigateByUrl('/login');
    }
  }

  protected async signOut(): Promise<void> {
    try {
      await firstValueFrom(this.auth.logout());
    } catch {
      // A sessão local já foi encerrada; o servidor expira o token sozinho.
    }
    await this.router.navigateByUrl('/login');
  }
}
