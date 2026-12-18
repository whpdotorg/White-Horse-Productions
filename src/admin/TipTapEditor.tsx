import React, {useEffect, useState} from 'react';
import ImageExtension from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import PlaceholderExtension from '@tiptap/extension-placeholder';
import TextAlignExtension from '@tiptap/extension-text-align';
import {EditorContent, useEditor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Undo2,
  Unlink,
} from 'lucide-react';
import type {MediaRecord, TipTapDoc} from '../../worker/types.ts';
import {MediaLibraryView} from './MediaLibraryView.tsx';

const CaptionedImage = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      caption: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-caption') || '',
        renderHTML: (attributes) => {
          if (!attributes.caption) return {};
          return {'data-caption': attributes.caption};
        },
      },
    };
  },
});

interface TipTapEditorProps {
  value: TipTapDoc;
  onChange: (doc: TipTapDoc) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

function isSafeLinkInput(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export const TipTapEditor: React.FC<TipTapEditorProps> = ({value, onChange, onNotify}) => {
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [activeImageAttrs, setActiveImageAttrs] = useState<{
    alt: string;
    caption: string;
  } | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {levels: [1, 2, 3]},
        link: false,
        codeBlock: false,
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        protocols: ['http', 'https', 'mailto'],
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          class: 'text-[#E7C65A] underline decoration-[#D4AF37]/50 underline-offset-4',
        },
      }),
      CaptionedImage.configure({
        allowBase64: false,
        HTMLAttributes: {
          class: 'my-4 max-h-[420px] w-full rounded-xl border border-[#1d2b48] object-cover',
        },
      }),
      TextAlignExtension.configure({
        types: ['heading', 'paragraph'],
      }),
      PlaceholderExtension.configure({
        placeholder:
          'Write your production story, technical architecture breakdown, and event highlights...',
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'min-h-[380px] max-w-none px-5 py-4 text-sm leading-relaxed text-[#E2E8F0] focus:outline-none [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:text-[#F4F6FA] [&_h1]:mt-5 [&_h1]:mb-2 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-[#F4F6FA] [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#E7C65A] [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_blockquote]:border-y [&_blockquote]:border-[#1d2b48] [&_blockquote]:bg-[#060911]/60 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:my-4 [&_blockquote]:font-display [&_blockquote]:text-lg [&_blockquote]:italic [&_hr]:border-[#D4AF37]/40 [&_hr]:my-6',
      },
    },
    onUpdate: ({editor: ed}) => {
      onChange(ed.getJSON() as TipTapDoc);
    },
    onSelectionUpdate: ({editor: ed}) => {
      if (ed.isActive('image')) {
        const attrs = ed.getAttributes('image');
        setActiveImageAttrs({
          alt: String(attrs.alt || ''),
          caption: String(attrs.caption || ''),
        });
      } else {
        setActiveImageAttrs(null);
      }
    },
  });

  // Sync external post load without resetting mid-typing
  useEffect(() => {
    if (!editor || !value) return;
    const currentStr = JSON.stringify(editor.getJSON());
    const nextStr = JSON.stringify(value);
    if (currentStr !== nextStr && !editor.isFocused) {
      editor.commands.setContent(value);
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="h-[440px] animate-pulse rounded-xl border border-[#1d2b48] bg-[#060911]" />
    );
  }

  const handleOpenLinkModal = () => {
    const currentHref = String(editor.getAttributes('link').href || '');
    setLinkUrl(currentHref);
    setLinkError(null);
    setLinkModalOpen(true);
  };

  const handleApplyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setLinkModalOpen(false);
      return;
    }
    if (!isSafeLinkInput(trimmed)) {
      setLinkError('Enter a valid https://, http://, mailto:, or /relative URL.');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({href: trimmed}).run();
    setLinkModalOpen(false);
  };

  const handleInsertMedia = (media: MediaRecord) => {
    editor
      .chain()
      .focus()
      .setImage({
        src: media.url,
        alt: media.alt_text || media.filename,
        caption: media.caption || '',
      } as Parameters<typeof editor.commands.setImage>[0])
      .run();
    setMediaModalOpen(false);
  };

  const handleUpdateSelectedImage = () => {
    if (!activeImageAttrs) return;
    editor
      .chain()
      .focus()
      .updateAttributes('image', {
        alt: activeImageAttrs.alt,
        caption: activeImageAttrs.caption,
      })
      .run();
    onNotify?.('Updated inline image alt text and caption.', 'success');
  };

  const ToolbarBtn = ({
    active,
    onClick,
    title,
    disabled = false,
    children,
  }: {
    active?: boolean;
    onClick: () => void;
    title: string;
    disabled?: boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs transition-colors ${
        active
          ? 'bg-[#D4AF37] text-[#060911]'
          : 'text-[#A3B1C6] hover:bg-[#10192e] hover:text-[#F4F6FA]'
      } disabled:opacity-35`}
    >
      {children}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-[#1d2b48] bg-[#060911]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#1b2844] bg-[#0b1120] p-2">
        <ToolbarBtn
          title="Heading 1"
          active={editor.isActive('heading', {level: 1})}
          onClick={() => editor.chain().focus().toggleHeading({level: 1}).run()}
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 2"
          active={editor.isActive('heading', {level: 2})}
          onClick={() => editor.chain().focus().toggleHeading({level: 2}).run()}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 3"
          active={editor.isActive('heading', {level: 3})}
          onClick={() => editor.chain().focus().toggleHeading({level: 3}).run()}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Paragraph"
          active={editor.isActive('paragraph')}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-[#1b2844]" />

        <ToolbarBtn
          title="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Add or Edit Link"
          active={editor.isActive('link')}
          onClick={handleOpenLinkModal}
        >
          <Link2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        {editor.isActive('link') && (
          <ToolbarBtn
            title="Remove Link"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            <Unlink className="h-3.5 w-3.5" />
          </ToolbarBtn>
        )}

        <span className="mx-1 h-5 w-px bg-[#1b2844]" />

        <ToolbarBtn
          title="Bullet List"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Ordered List"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Blockquote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Horizontal Separator"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-[#1b2844]" />

        <ToolbarBtn
          title="Align Left"
          active={editor.isActive({textAlign: 'left'})}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Align Center"
          active={editor.isActive({textAlign: 'center'})}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Align Right"
          active={editor.isActive({textAlign: 'right'})}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          title="Justify"
          active={editor.isActive({textAlign: 'justify'})}
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        >
          <AlignJustify className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-[#1b2844]" />

        <ToolbarBtn title="Insert Image from Media Library" onClick={() => setMediaModalOpen(true)}>
          <span className="flex items-center gap-1.5 text-[11px] font-medium">
            <ImagePlus className="h-3.5 w-3.5 text-[#E7C65A]" /> Insert Image
          </span>
        </ToolbarBtn>

        <div className="ml-auto flex items-center gap-1">
          <ToolbarBtn
            title="Undo"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn
            title="Redo"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
        </div>
      </div>

      {/* Inline Selected Image Alt & Caption Editor */}
      {activeImageAttrs && (
        <div className="flex flex-wrap items-center gap-3 border-b border-[#D4AF37]/30 bg-[#10192e] px-4 py-2.5 text-xs">
          <span className="font-medium text-[#E7C65A]">Selected Image:</span>
          <input
            type="text"
            value={activeImageAttrs.alt}
            onChange={(e) => setActiveImageAttrs({...activeImageAttrs, alt: e.target.value})}
            placeholder="Image alt text..."
            className="h-8 min-w-[180px] flex-1 rounded border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
          />
          <input
            type="text"
            value={activeImageAttrs.caption}
            onChange={(e) => setActiveImageAttrs({...activeImageAttrs, caption: e.target.value})}
            placeholder="Image caption..."
            className="h-8 min-w-[200px] flex-1 rounded border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleUpdateSelectedImage}
            className="h-8 rounded bg-[#D4AF37] px-3 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
          >
            Apply Caption
          </button>
        </div>
      )}

      {/* Rich Text Surface */}
      <EditorContent editor={editor} />

      {/* Hyperlink Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleApplyLink}
            className="w-full max-w-md rounded-xl border border-[#1b2844] bg-[#0b1120] p-6"
          >
            <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">Insert Hyperlink</h3>
            <p className="mt-1 text-xs text-[#A3B1C6]">
              Provide an https://, http://, mailto:, or internal path URL. Leave blank to remove link.
            </p>
            {linkError && (
              <p className="mt-3 text-xs text-rose-300">{linkError}</p>
            )}
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://whitehorseproductions.org/portfolio"
              autoFocus
              className="mt-4 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="h-9 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
              >
                Apply Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Picker Modal */}
      {mediaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <MediaLibraryView
              pickerMode
              onSelectMedia={handleInsertMedia}
              onClosePicker={() => setMediaModalOpen(false)}
              onNotify={onNotify}
            />
          </div>
        </div>
      )}
    </div>
  );
};
