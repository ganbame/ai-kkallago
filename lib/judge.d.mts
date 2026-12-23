export function body(text: string): string;
export function mentions(text: string, names: string[], others?: string[]): string[];
export function judge(text: string, names: string[], others?: string[]): '0' | 'r' | 'w' | 't';
export const AI_OF: Record<string, string>;
export function aiOf(id: string): string | undefined;
