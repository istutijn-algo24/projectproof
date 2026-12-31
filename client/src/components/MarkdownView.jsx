import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import MermaidDiagram from './MermaidDiagram.jsx';

export default function MarkdownView({ content }) {
  return (
    <div className="prose prose-slate max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-[#0F766E] prose-a:no-underline hover:prose-a:underline prose-code:rounded prose-code:bg-slate-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.85em] prose-code:text-slate-800 prose-code:before:content-none prose-code:after:content-none prose-pre:bg-[#0B1220] prose-pre:text-slate-100 prose-table:text-sm prose-th:bg-slate-50">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const lang = match ? match[1] : '';
            const rawCode = String(children).replace(/\n$/, '');

            if (lang === 'mermaid') {
              return (
                <div className="not-prose my-5">
                  <MermaidDiagram chart={rawCode} title="Architecture Diagram" />
                </div>
              );
            }

            if (!className && !rawCode.includes('\n')) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }

            return (
              <code className={`font-mono text-xs ${className || ''}`} {...props}>
                {children}
              </code>
            );
          },
          a({ href, children, ...props }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                {children}
              </a>
            );
          },
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
