import React from 'react';
import type {TipTapDoc, TipTapMark, TipTapNode} from '../../worker/types.ts';
import {ResilientImage} from './ResilientImage.tsx';

function getSafeHref(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return null;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getAlignmentClass(attrs?: Record<string, unknown>): string {
  const align = typeof attrs?.textAlign === 'string' ? attrs.textAlign : 'left';
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  if (align === 'justify') return 'text-justify';
  return 'text-left';
}

function renderTextWithMarks(text: string, marks: TipTapMark[] | undefined, key: string): React.ReactNode {
  let content: React.ReactNode = text;
  if (!Array.isArray(marks) || marks.length === 0) return content;

  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    if (mark.type === 'bold') {
      content = <strong key={`${key}-b-${i}`} className="font-semibold text-[#F4F6FA]">{content}</strong>;
    } else if (mark.type === 'italic') {
      content = <em key={`${key}-i-${i}`} className="italic text-[#E2E8F0]">{content}</em>;
    } else if (mark.type === 'link') {
      const safeHref = getSafeHref(mark.attrs?.href);
      if (safeHref) {
        const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
        content = (
          <a
            key={`${key}-l-${i}`}
            href={safeHref}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="text-[#E7C65A] underline decoration-[#D4AF37]/50 underline-offset-4 transition-colors hover:text-[#F8E7A6] hover:decoration-[#E7C65A]"
          >
            {content}
          </a>
        );
      }
    }
  }
  return content;
}

function renderInlineNodes(nodes: TipTapNode[] | undefined, keyPrefix: string): React.ReactNode {
  if (!Array.isArray(nodes) || nodes.length === 0) return null;
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.type === 'text') {
      return (
        <React.Fragment key={key}>
          {renderTextWithMarks(node.text || '', node.marks, key)}
        </React.Fragment>
      );
    }
    if (node.type === 'hardBreak') {
      return <br key={key} />;
    }
    return null;
  });
}

function renderBlockNode(node: TipTapNode, index: number, keyPrefix: string): React.ReactNode {
  const key = `${keyPrefix}-${index}`;
  const alignClass = getAlignmentClass(node.attrs);

  switch (node.type) {
    case 'paragraph': {
      const inline = renderInlineNodes(node.content, key);
      return (
        <p
          key={key}
          className={`text-base leading-[1.85] text-[#CBD5E1] sm:text-[17px] ${alignClass}`}
        >
          {inline ?? <span className="inline-block h-4" />}
        </p>
      );
    }

    case 'heading': {
      const level = Number(node.attrs?.level);
      const inline = renderInlineNodes(node.content, key);
      if (level === 1) {
        return (
          <h1
            key={key}
            className={`pt-4 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl ${alignClass}`}
          >
            {inline}
          </h1>
        );
      }
      if (level === 3) {
        return (
          <h3
            key={key}
            className={`pt-3 font-display text-2xl font-semibold text-[#E7C65A] ${alignClass}`}
          >
            {inline}
          </h3>
        );
      }
      return (
        <h2
          key={key}
          className={`pt-4 font-display text-2xl font-semibold tracking-tight text-[#F4F6FA] sm:text-3xl ${alignClass}`}
        >
          {inline}
        </h2>
      );
    }

    case 'bulletList': {
      return (
        <ul key={key} className="space-y-2.5 pl-6 text-base leading-relaxed text-[#CBD5E1] list-disc marker:text-[#D4AF37]">
          {(node.content || []).map((child, idx) => renderBlockNode(child, idx, key))}
        </ul>
      );
    }

    case 'orderedList': {
      return (
        <ol key={key} className="space-y-2.5 pl-6 text-base leading-relaxed text-[#CBD5E1] list-decimal marker:text-[#D4AF37]">
          {(node.content || []).map((child, idx) => renderBlockNode(child, idx, key))}
        </ol>
      );
    }

    case 'listItem': {
      return (
        <li key={key} className="pl-1">
          {(node.content || []).map((child, idx) => renderBlockNode(child, idx, key))}
        </li>
      );
    }

    case 'blockquote': {
      return (
        <blockquote
          key={key}
          className="my-6 border-y border-[#1b2844] bg-[#0b1120]/70 px-6 py-5 font-display text-xl italic leading-relaxed text-[#F4F6FA] sm:text-2xl"
        >
          {(node.content || []).map((child, idx) => renderBlockNode(child, idx, key))}
        </blockquote>
      );
    }

    case 'horizontalRule': {
      return <div key={key} className="gold-hairline my-8 opacity-60" />;
    }

    case 'image': {
      const safeSrc = getSafeHref(node.attrs?.src);
      if (!safeSrc) return null;
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : '';
      const caption = typeof node.attrs?.caption === 'string' ? node.attrs.caption : '';
      return (
        <figure key={key} className="my-8 overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120]">
          <ResilientImage
            src={safeSrc}
            alt={alt || caption || 'White Horse Productions article photograph'}
            className="max-h-[540px] w-full object-cover"
            loading="lazy"
          />
          {caption && (
            <figcaption className="border-t border-[#1b2844]/80 px-5 py-3 text-xs leading-relaxed text-[#A3B1C6]">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    default:
      return null;
  }
}

interface TipTapRendererProps {
  doc: TipTapDoc;
}

export const TipTapRenderer: React.FC<TipTapRendererProps> = ({doc}) => {
  const nodes = Array.isArray(doc?.content) ? doc.content : [];
  return (
    <div className="space-y-5">
      {nodes.map((node, index) => renderBlockNode(node, index, 'tt'))}
    </div>
  );
};
