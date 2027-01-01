'use client';

import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MarkdownNode = {
  type: string;
  value?: string;
  children?: MarkdownNode[];
};

// Keep single line breaks visible, as they were when pages were plain text.
function remarkLineBreaks() {
  return (tree: MarkdownNode) => {
    const visit = (node: MarkdownNode) => {
      if (!node.children) return;
      node.children = node.children.flatMap((child) => {
        if (child.type === 'text' && child.value?.includes('\n')) {
          return child.value.split('\n').flatMap((part, i): MarkdownNode[] => {
            const pieces: MarkdownNode[] = i > 0 ? [{ type: 'break' }] : [];
            if (part) pieces.push({ type: 'text', value: part });
            return pieces;
          });
        }
        visit(child);
        return [child];
      });
    };
    visit(tree);
  };
}

const components: Components = {
  h1: ({ ...props }) => (
    <h1
      className="mt-5 mb-3 text-xl font-bold leading-snug text-white first:mt-0"
      {...props}
    />
  ),
  h2: ({ ...props }) => (
    <h2
      className="mt-5 mb-2 text-lg font-semibold leading-snug text-sky-200 first:mt-0"
      {...props}
    />
  ),
  h3: ({ ...props }) => (
    <h3
      className="mt-4 mb-2 text-base font-semibold leading-snug text-sky-200 first:mt-0"
      {...props}
    />
  ),
  h4: ({ ...props }) => (
    <h4
      className="mt-3 mb-1 text-sm font-semibold text-white first:mt-0"
      {...props}
    />
  ),
  h5: ({ ...props }) => (
    <h5
      className="mt-3 mb-1 text-sm font-semibold text-white first:mt-0"
      {...props}
    />
  ),
  h6: ({ ...props }) => (
    <h6
      className="mt-3 mb-1 text-sm font-semibold text-slate-100 first:mt-0"
      {...props}
    />
  ),
  p: ({ ...props }) => <p className="my-3 first:mt-0 last:mb-0" {...props} />,
  ul: ({ className, ...props }) => (
    <ul
      className={`my-2 list-outside list-disc space-y-1.5 pl-5 marker:text-sky-300 first:mt-0 last:mb-0 ${className ?? ''}`}
      {...props}
    />
  ),
  ol: ({ className, ...props }) => (
    <ol
      className={`my-2 list-outside list-decimal space-y-1.5 pl-6 marker:text-sky-300 first:mt-0 last:mb-0 ${className ?? ''}`}
      {...props}
    />
  ),
  li: ({ className, ...props }) => (
    <li
      className={`pl-1 [&.task-list-item]:-ml-5 [&.task-list-item]:list-none ${className ?? ''}`}
      {...props}
    />
  ),
  a: ({ href, ...props }) => (
    <a
      {...props}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-words text-sky-300 underline decoration-sky-400/60 underline-offset-2 [overflow-wrap:anywhere] hover:text-sky-200"
    />
  ),
  strong: ({ ...props }) => (
    <strong className="font-semibold text-white" {...props} />
  ),
  del: ({ ...props }) => <del className="text-slate-400" {...props} />,
  blockquote: ({ ...props }) => (
    <blockquote
      className="my-3 border-l-2 border-sky-400/50 pl-3 text-slate-300 italic"
      {...props}
    />
  ),
  hr: ({ ...props }) => <hr className="my-4 border-white/15" {...props} />,
  code: ({ className, ...props }) => (
    <code
      className={`rounded bg-white/10 px-1 py-0.5 font-mono text-[0.9em] text-amber-100 [overflow-wrap:anywhere] ${className ?? ''}`}
      {...props}
    />
  ),
  pre: ({ ...props }) => (
    <pre
      className="my-3 max-w-full whitespace-pre-wrap rounded-lg bg-black/25 p-3 [overflow-wrap:anywhere] [&>code]:bg-transparent [&>code]:p-0"
      {...props}
    />
  ),
  table: ({ ...props }) => (
    <div className="my-3 max-w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm" {...props} />
    </div>
  ),
  th: ({ ...props }) => (
    <th
      className="border border-white/15 bg-white/5 px-2 py-1.5 font-semibold text-white"
      {...props}
    />
  ),
  td: ({ ...props }) => (
    <td className="border border-white/15 px-2 py-1.5" {...props} />
  ),
  img: ({ alt, ...props }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={alt ?? ''} className="my-2 h-auto max-w-full" />
  ),
  input: ({ ...props }) => <input {...props} className="mr-1.5 align-middle" />,
};

export default function JournalMarkdown({ content }: { content: string }) {
  return (
    <div className="min-w-0 max-w-full text-sm text-slate-200 leading-relaxed break-words [overflow-wrap:anywhere]">
      <Markdown
        remarkPlugins={[remarkGfm, remarkLineBreaks]}
        components={components}
      >
        {content}
      </Markdown>
    </div>
  );
}
