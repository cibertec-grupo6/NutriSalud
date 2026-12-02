import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';

@Component({
  selector: 'app-acceso-denegado',
  standalone: true,
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="denied-page">
      <section class="denied-card">
        <span class="denied-icon" aria-hidden="true">!</span>
        <h1>Acceso denegado</h1>
        <p>Tu perfil no tiene permisos para consultar este recurso.</p>
        <p class="denied-card__hint">Solicita acceso al administrador de tu empresa.</p>
        <button mat-flat-button type="button" (click)="volver()">Volver al acceso</button>
      </section>
    </main>
  `,
  styles: `
    :host { display: block; }
    .denied-page {
      min-height: 100vh;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f5f9fc;
    }
    .denied-card {
      width: min(460px, 100%);
      box-sizing: border-box;
      padding: 44px 40px 40px;
      border-top: 4px solid #c8102e;
      border-radius: 12px;
      background: #ffffff;
      box-shadow: 0 20px 60px rgba(13, 52, 94, 0.08);
      text-align: center;
      color: #0d345e;
    }
    .denied-icon {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin: 0 auto 22px;
      border-radius: 50%;
      background: #fee2e6;
      color: #c8102e;
      font-size: 30px;
      font-weight: 700;
    }
    h1 { margin: 0 0 12px; font-size: 26px; }
    p { margin: 0 0 10px; color: #64748b; font-size: 14px; line-height: 1.5; }
    .denied-card__hint { margin-bottom: 28px; font-size: 12px; color: #94a3b8; }
    button { background: #0d345e; color: #ffffff; }
  `,
})
export class AccesoDenegadoComponent {
  private readonly router = inject(Router);

  volver(): void {
    void this.router.navigateByUrl('/login');
  }
}
