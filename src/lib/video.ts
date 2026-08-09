/** Build a YouTube search URL for form demos (stable; always finds content). */
export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function formVideoUrl(exerciseName: string): string {
  return youtubeSearchUrl(`${exerciseName} proper form`);
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
