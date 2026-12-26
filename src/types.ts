export type PageId = 'home' | 'defense' | 'foreign' | 'interior' | 'economy' | 'education' | 'media' | 'ai' | 'admin';
export type ThemeMode = 'dark' | 'light';
export type ViewDensity = 'simple' | 'advanced';
export type IraqSnapshot = any;
export interface DirectiveItem { id: string; ministry: any; title: string; body: string; priority: any; author: string; [k: string]: any }
export interface ArchiveEntry { id: string; termNumber: number; president: string; party: string; startDate: string; endDate: string; notes: string; [k: string]: any }
export interface AdminConfig {
  paperStock: number | null; barrelStock: number | null;
  paperDailyBurn: number; barrelDailyBurn: number;
  pinnedOrderText: string; customAnnouncement: string;
  directives: DirectiveItem[]; archiveEntries: ArchiveEntry[];
  aiProvider: any; aiApiKey: string; aiModel: string; wareraApiKey: string;
}
