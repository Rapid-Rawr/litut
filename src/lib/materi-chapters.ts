import materiData from "@/data/materi-data.json";

export type SubchapterStatus = "published" | "draft";

export interface ChapterSection {
  heading: string;
  paragraphs: readonly string[];
  bullets: readonly string[];
}

export interface ExampleProblem {
  title: string;
  question: string;
  steps: readonly string[];
}

export interface VideoResource {
  title: string;
  youtubeId?: string;
  playlistId?: string;
  url: string;
}

export interface Subchapter {
  id: string;
  letter: string;
  title: string;
  status: SubchapterStatus;
  summary: string;
  sections: readonly ChapterSection[];
  examples: readonly ExampleProblem[];
  videos: readonly VideoResource[];
}

export interface ChapterLkm {
  id: string;
  title: string;
  subtitle: string;
  instructions: string;
  canvaUrl: string;
  submissionUrl: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  description: string;
  accentClass: string;
  badgeClass: string;
  subchapters: readonly Subchapter[];
  lkm: ChapterLkm;
}

export const LKM_SUBMISSION_URL: string = materiData.lkmSubmissionUrl;
export const CHAPTERS: readonly Chapter[] = materiData.chapters as readonly Chapter[];

/**
 * Resolves the YouTube embed URL for either a single video or a playlist.
 */
export function getYoutubeEmbedUrl(video: VideoResource): string {
  if (video.playlistId) {
    return `https://www.youtube.com/embed/videoseries?list=${video.playlistId}`;
  }
  return `https://www.youtube.com/embed/${video.youtubeId ?? ""}`;
}

export const MATERI_PROGRESS_STORAGE_KEY = "kalkulusku:materi-subchapter-progress";
export const LKM_STORAGE_KEY = "kalkulusku:lkm-bab-responses";

export type SubchapterProgressMap = Record<string, boolean>;
export type LkmResponseMap = Record<string, string>;

export function loadSubchapterProgress(): SubchapterProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MATERI_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const clean: SubchapterProgressMap = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (value === true) clean[id] = true;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveSubchapterProgress(progress: SubchapterProgressMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MATERI_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors in private mode.
  }
}

export function loadLkmResponses(): LkmResponseMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LKM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const clean: LkmResponseMap = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") clean[id] = value;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveLkmResponses(responses: LkmResponseMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LKM_STORAGE_KEY, JSON.stringify(responses));
  } catch {
    // Ignore storage errors in private mode.
  }
}
