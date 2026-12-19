import type {
  EmbeddedMediaItem,
  EmbeddedMediaPlacement,
  EmbeddedMediaProvider,
  EmbeddedMediaType,
} from '../../worker/types.ts';

export interface ParsedEmbedResult {
  provider: EmbeddedMediaProvider;
  media_type: EmbeddedMediaType;
  external_id: string;
  url: string;
  embed_url: string;
  canChooseCarousel: boolean;
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const INSTAGRAM_CODE_RE = /^[A-Za-z0-9_-]{5,32}$/;

/**
 * Parses and strictly validates a public Instagram or YouTube URL.
 * Rejects raw HTML/iframe/script snippets and any non-allowlisted hostnames.
 */
export function parseEmbeddedMediaUrl(rawInput: string): ParsedEmbedResult | null {
  if (typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 500) return null;

  // Reject pasted HTML / iframe / script tags immediately
  if (/[<>]/.test(trimmed)) return null;

  let normalized = trimmed;
  if (!/^https?:\/\//i.test(normalized)) {
    if (
      /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|instagram\.com)\//i.test(normalized)
    ) {
      normalized = `https://${normalized}`;
    } else {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const segments = parsed.pathname.split('/').filter(Boolean);

  // YouTube parsing
  if (host === 'youtu.be') {
    const id = segments[0] || '';
    if (!YOUTUBE_ID_RE.test(id)) return null;
    return {
      provider: 'youtube',
      media_type: 'video',
      external_id: id,
      url: `https://www.youtube.com/watch?v=${id}`,
      embed_url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
      canChooseCarousel: false,
    };
  }

  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (segments[0] === 'shorts' && segments[1] && YOUTUBE_ID_RE.test(segments[1])) {
      const id = segments[1];
      return {
        provider: 'youtube',
        media_type: 'short',
        external_id: id,
        url: `https://www.youtube.com/shorts/${id}`,
        embed_url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        canChooseCarousel: false,
      };
    }

    if (
      (segments[0] === 'embed' || segments[0] === 'live') &&
      segments[1] &&
      YOUTUBE_ID_RE.test(segments[1])
    ) {
      const id = segments[1];
      return {
        provider: 'youtube',
        media_type: 'video',
        external_id: id,
        url: `https://www.youtube.com/watch?v=${id}`,
        embed_url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        canChooseCarousel: false,
      };
    }

    if (segments[0] === 'watch') {
      const id = parsed.searchParams.get('v') || '';
      if (!YOUTUBE_ID_RE.test(id)) return null;
      return {
        provider: 'youtube',
        media_type: 'video',
        external_id: id,
        url: `https://www.youtube.com/watch?v=${id}`,
        embed_url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        canChooseCarousel: false,
      };
    }

    return null;
  }

  // Instagram parsing (/p/CODE, /reel/CODE, /reels/CODE, or /username/p/CODE)
  if (host === 'instagram.com' || host === 'instagr.am') {
    let typeSeg = '';
    let code = '';

    if (
      segments.length >= 2 &&
      (segments[0] === 'p' || segments[0] === 'reel' || segments[0] === 'reels')
    ) {
      typeSeg = segments[0];
      code = segments[1];
    } else if (
      segments.length >= 3 &&
      (segments[1] === 'p' || segments[1] === 'reel' || segments[1] === 'reels')
    ) {
      typeSeg = segments[1];
      code = segments[2];
    } else {
      return null;
    }

    if (!INSTAGRAM_CODE_RE.test(code)) return null;

    if (typeSeg === 'reel' || typeSeg === 'reels') {
      return {
        provider: 'instagram',
        media_type: 'reel',
        external_id: code,
        url: `https://www.instagram.com/reel/${code}/`,
        embed_url: `https://www.instagram.com/reel/${code}/embed/`,
        canChooseCarousel: false,
      };
    }

    return {
      provider: 'instagram',
      media_type: 'post',
      external_id: code,
      url: `https://www.instagram.com/p/${code}/`,
      embed_url: `https://www.instagram.com/p/${code}/embed/`,
      canChooseCarousel: true,
    };
  }

  return null;
}

export function getEmbedTypeLabel(provider: EmbeddedMediaProvider, mediaType: EmbeddedMediaType): string {
  if (provider === 'instagram') {
    if (mediaType === 'reel') return 'Instagram · Reel';
    if (mediaType === 'carousel') return 'Instagram · Carousel';
    return 'Instagram · Post';
  }
  if (mediaType === 'short') return 'YouTube · Short';
  return 'YouTube · Video';
}

export function isVerticalEmbed(item: Pick<EmbeddedMediaItem, 'provider' | 'media_type'>): boolean {
  return item.media_type === 'reel' || item.media_type === 'short';
}

export function getYouTubeThumbnailUrl(externalId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(externalId)}/hqdefault.jpg`;
}

export function normalizePlacement(raw: unknown): EmbeddedMediaPlacement {
  if (raw === 'top' || raw === 'inline' || raw === 'bottom') return raw;
  return 'inline';
}

export function sanitizeEmbeddedMediaArray(raw: unknown): EmbeddedMediaItem[] {
  let list: unknown = raw;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  const result: EmbeddedMediaItem[] = [];
  for (let i = 0; i < list.length && result.length < 20; i++) {
    const entry = list[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawUrl = typeof obj.url === 'string' ? obj.url : '';
    const parsed = parseEmbeddedMediaUrl(rawUrl);
    if (!parsed) continue;

    // Allow admin to label an Instagram /p/ post as a carousel; server derives everything else
    const mediaType: EmbeddedMediaType =
      parsed.canChooseCarousel && obj.media_type === 'carousel'
        ? 'carousel'
        : parsed.media_type;

    const rawId = typeof obj.id === 'string' ? obj.id.trim().slice(0, 80) : '';
    const id = rawId && /^[A-Za-z0-9_-]+$/.test(rawId) ? rawId : `embed-${i + 1}-${parsed.external_id}`;
    const caption = typeof obj.caption === 'string' ? obj.caption.trim().slice(0, 300) : '';

    result.push({
      id,
      provider: parsed.provider,
      media_type: mediaType,
      url: parsed.url,
      embed_url: parsed.embed_url,
      external_id: parsed.external_id,
      caption,
      placement: normalizePlacement(obj.placement),
      sort_order: result.length,
    });
  }

  return result;
}
