export interface SiteSettings {
  siteTitle: string;
  siteDescription: string;
  heroTitle: string;
  heroSubtitle: string;
  serverIp: string;
  serverPort: string;
  bedrockPort?: string;
  serverVersion: string;
  maxPlayers: string;
  discordUrl: string;
  footerText: string;
  javaEnabled?: string;
  bedrockEnabled?: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
  icon: string | null;
}

export interface SiteResponse {
  settings: SiteSettings;
  socials: SocialLink[];
}

export interface ServerStatusData {
  online: boolean;
  players: { online: number; max: number };
  version: string | { name: string; protocol: number } | null;
  motd: string[];
  icon: string | null;
  lastUpdated: string | null;
  stale: boolean;
  cached: boolean;
}

export interface ServerStatusResponse {
  host: string;
  javaPort: number;
  bedrockPort: number;
  javaEnabled: boolean;
  bedrockEnabled: boolean;
  java: ServerStatusData;
}

export interface Feature { id: string; title: string; description: string; icon: string; sortOrder: number; }
export interface Rule { id: string; title: string; body: string; sortOrder: number; }
export interface Faq { id: string; question: string; answer: string; sortOrder: number; }
export interface StaffMember { id: string; name: string; role: string; bio: string | null; avatarUrl: string | null; uuid: string | null; sortOrder: number; }