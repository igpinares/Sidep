import { inject, Injectable } from '@angular/core';
import { RouteReuseStrategy } from '@angular/router';
import { SidepRouteReuseStrategy } from '../routing/sidep-route-reuse.strategy';

/** Permite invalidar pantallas cacheadas tras mutaciones (partes, carros, etc.). */
@Injectable({ providedIn: 'root' })
export class RouteReuseControlService {
  private readonly strategy = inject(RouteReuseStrategy) as SidepRouteReuseStrategy;

  clearRoute(key: string): void {
    this.strategy.clear(key);
  }

  clearAll(): void {
    this.strategy.clear();
  }
}
