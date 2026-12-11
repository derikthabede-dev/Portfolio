/* ==========================================================================
   AUTH — the owner's login session (closing the tab logs you out).
   ========================================================================== */
import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiClient } from './api-client';

interface StoredSession {
  token: string;
  expiresAt: number;
}

const STORAGE_KEY = 'dt-portfolio.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClient);
  private readonly session = signal<StoredSession | null>(this.restore());

  readonly isLoggedIn = computed(() => {
    const session = this.session();
    return session !== null && session.expiresAt > Date.now();
  });

  get token(): string | null {
    const session = this.session();
    return session && session.expiresAt > Date.now() ? session.token : null;
  }

  async login(password: string): Promise<void> {
    const response = await this.api.login(password);
    const session: StoredSession = { token: response.token, expiresAt: Date.parse(response.expiresAt) };
    this.write(session);
    this.session.set(session);
  }

  logout(): void {
    this.write(null);
    this.session.set(null);
  }

  private restore(): StoredSession | null {
    try {
      const session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as StoredSession | null;
      return session && session.expiresAt > Date.now() ? session : null;
    } catch {
      return null;
    }
  }

  private write(session: StoredSession | null): void {
    try {
      if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // storage blocked: the session just won't survive a refresh
    }
  }
}