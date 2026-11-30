import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import type gsap from 'gsap';
import { filter, map, switchMap } from 'rxjs';
import { SchoolContentService } from '../core/services/school-content.service';
import { FooterComponent } from '../shared/components/footer/footer.component';
import { HeaderComponent } from '../shared/components/header/header.component';
import { initRouteGsapAnimations } from '../shared/utils/gsap-reveal';

@Component({
  selector: 'app-school-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './school-layout.component.html',
  host: {
    class: 'flex min-h-dvh flex-col',
  },
})
export class SchoolLayoutComponent {
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly content = inject(SchoolContentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly mainContentRef = viewChild<ElementRef<HTMLElement>>('mainContent');

  private previousPath = '';
  private routeGsapCtx: gsap.Context | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.routeGsapCtx?.revert();
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split('?')[0].split('#')[0]),
        switchMap((pathname) => {
          if (this.previousPath && this.previousPath !== pathname) {
            this.mainContentRef()?.nativeElement.focus({ preventScroll: true });
          }
          this.previousPath = pathname;
          this.scheduleRouteAnimations(pathname);
          return this.content.getPageTitle$(pathname);
        }),
        takeUntilDestroyed(),
      )
      .subscribe((title) => {
        this.titleService.setTitle(title);
      });
  }

  private scheduleRouteAnimations(pathname: string): void {
    this.routeGsapCtx?.revert();
    this.routeGsapCtx = null;

    if (!isPlatformBrowser(this.platformId) || pathname === '/') {
      return;
    }

    requestAnimationFrame(() => {
      const mainEl = this.mainContentRef()?.nativeElement;
      if (mainEl) {
        this.routeGsapCtx = initRouteGsapAnimations(mainEl);
      }
    });
  }
}
