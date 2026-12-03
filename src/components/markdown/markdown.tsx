import { useMemo } from 'react';
import { renderMarkdown } from '@/lib/markdown';

type MarkdownProps = {
  content: string;
  className?: string;
};

/** Renders repository-authored Markdown in both Worker SSR and the client. */
export function Markdown({ content, className }: MarkdownProps) {
  const result = useMemo(() => renderMarkdown(content), [content]);
  // Content comes from the repository's content collections, not user input.
  // Avoid DOM-based HTML parsers: the Workers runtime has no browser document.
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: result.markup }}
    />
  );
}
