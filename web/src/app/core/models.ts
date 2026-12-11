/* ==========================================================================
   MODELS — TypeScript shapes that match the C# API exactly.
   ========================================================================== */
import type { ThemeKey } from '../graph/types';

export type { ThemeKey };
export type NodeType = 'Profile' | 'Year' | 'Chapter' | 'Entry';

export interface PortfolioNode {
  id: string;
  parentId: string | null;
  type: NodeType;
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
  mediaUrl: string | null;
  linkUrl: string | null;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export interface Profile {
  firstName: string;
  surname: string;
  email: string;
  githubUrl: string | null;
  linkedinUrl: string | null;
  cvUrl: string | null;
  cvFileName: string | null;
}

export interface PortfolioGraph {
  profile: Profile;
  theme: ThemeKey;
  nodes: PortfolioNode[];
  generatedAt: string;
}

export interface NodeInput {
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
  mediaUrl: string | null;
  linkUrl: string | null;
  isPublished: boolean;
}

export type ProfileInput = Profile;

export interface ContactRequest {
  firstName: string;
  surname: string;
  email: string;
  message: string;
  website: string;
}

export interface ContactMessage {
  id: string;
  firstName: string;
  surname: string;
  email: string;
  message: string;
  sentAt: string;
  isRead: boolean;
}

export interface MediaUpload {
  url: string;
  fileName: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
}

export interface DeleteResponse {
  parentId: string;
  deletedCount: number;
}

export interface PublishResponse {
  url: string;
  publishedAt: string;
}