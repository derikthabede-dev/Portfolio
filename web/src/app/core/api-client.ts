/* ==========================================================================
   API CLIENT — every call to the C# API lives here.
   ========================================================================== */
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ContactMessage, ContactRequest, DeleteResponse, LoginResponse, MediaUpload,
  NodeInput, PortfolioGraph, PortfolioNode, Profile, ProfileInput, PublishResponse, ThemeKey
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  getSnapshot(): Promise<PortfolioGraph> {
    return firstValueFrom(this.http.get<PortfolioGraph>(`${environment.snapshotUrl}?v=${Date.now()}`));
  }

  getPublicGraph(): Promise<PortfolioGraph> {
    return firstValueFrom(this.http.get<PortfolioGraph>(`${this.base}/api/graph`));
  }

  getSampleGraph(): Promise<PortfolioGraph> {
    return firstValueFrom(this.http.get<PortfolioGraph>('sample-portfolio.json'));
  }

  sendContact(request: ContactRequest): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${this.base}/api/contact`, request));
  }

  login(password: string): Promise<LoginResponse> {
    return firstValueFrom(this.http.post<LoginResponse>(`${this.base}/api/auth/login`, { password }));
  }

  getAdminGraph(): Promise<PortfolioGraph> {
    return firstValueFrom(this.http.get<PortfolioGraph>(`${this.base}/api/admin/graph`));
  }

  createNode(parentId: string, input: NodeInput): Promise<PortfolioNode> {
    return firstValueFrom(this.http.post<PortfolioNode>(`${this.base}/api/admin/nodes/${parentId}/children`, input));
  }

  updateNode(id: string, input: NodeInput): Promise<PortfolioNode> {
    return firstValueFrom(this.http.put<PortfolioNode>(`${this.base}/api/admin/nodes/${id}`, input));
  }
  // ---- end of piece 1 ----
  
  deleteNode(id: string): Promise<DeleteResponse> {
    return firstValueFrom(this.http.delete<DeleteResponse>(`${this.base}/api/admin/nodes/${id}`));
  }

  moveNode(id: string, direction: -1 | 1): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${this.base}/api/admin/nodes/${id}/move`, { direction }));
  }

  updateProfile(input: ProfileInput): Promise<Profile> {
    return firstValueFrom(this.http.put<Profile>(`${this.base}/api/admin/profile`, input));
  }

  setTheme(theme: ThemeKey): Promise<void> {
    return firstValueFrom(this.http.put<void>(`${this.base}/api/admin/theme`, { theme }));
  }

  uploadMedia(kind: 'image' | 'cv', file: Blob, fileName: string): Promise<MediaUpload> {
    const form = new FormData();
    form.append('file', file, fileName);
    return firstValueFrom(this.http.post<MediaUpload>(`${this.base}/api/admin/media/${kind}`, form));
  }

  getMessages(): Promise<ContactMessage[]> {
    return firstValueFrom(this.http.get<ContactMessage[]>(`${this.base}/api/admin/messages`));
  }

  getUnreadCount(): Promise<number> {
    return firstValueFrom(this.http.get<number>(`${this.base}/api/admin/messages/unread-count`));
  }

  markAllMessagesRead(): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${this.base}/api/admin/messages/mark-all-read`, {}));
  }

  deleteMessage(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.base}/api/admin/messages/${id}`));
  }

  publish(): Promise<PublishResponse> {
    return firstValueFrom(this.http.post<PublishResponse>(`${this.base}/api/admin/publish`, {}));
  }
}

/** Turns any HTTP failure into one friendly sentence for a toast. */
export function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach the server. It may be waking up — try again in a few seconds.';
    if (error.status === 401) return 'Your session has expired. Please log in again.';
    if (error.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
    const problem = error.error as { errors?: Record<string, string[]>; title?: string } | null;
    const firstError = problem?.errors ? Object.values(problem.errors)[0]?.[0] : null;
    return firstError ?? problem?.title ?? `Request failed (${error.status}).`;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}