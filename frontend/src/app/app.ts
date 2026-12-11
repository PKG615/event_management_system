/**
 * FILE: Root component: hosts <router-outlet> and the route-loading progress bar.
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (navigating()) {
      <div class="route-loading-track" role="progressbar" aria-label="Loading page">
        <span class="route-loading-bar"></span>
      </div>
    }
    <main class="app-route-shell" [class.app-route-shell-loading]="navigating()">
      <router-outlet />
    </main>
  `,
})
/**
 * WHAT:  Root component.
 * WHY:   Shell for every page.
 * WHERE: main.ts
 */
export class App {
  private readonly router = inject(Router);
  protected readonly navigating = signal(false);

  constructor() {
    this.router.events.pipe(
      filter((event) => event instanceof NavigationStart || event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError),
    ).subscribe((event) => this.navigating.set(event instanceof NavigationStart));
  }
}
