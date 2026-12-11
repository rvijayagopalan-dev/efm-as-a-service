'use client';

import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

// react-markdown never renders raw HTML from the content (no rehype-raw), and it
// strips unsafe link protocols, so model output cannot inject markup or scripts.
const components: Components = {
  h1: ({ children }) => <h1 className="text-2xl font-bold text-white mt-6 mb-3 pb-2 border-b border-slate-700">{children}</h1>,
  h2: ({ children }) => <h2 className="text-xl font-bold text-blue-300 mt-6 mb-2">{children}</h2>,
  h3: ({ children }) => <h3 className="text-lg font-semibold text-slate-200 mt-4 mb-2">{children}</h3>,
  h4: ({ children }) => <h4 className="text-base font-semibold text-slate-300 mt-3 mb-1">{children}</h4>,
  p: ({ children }) => <p className="text-slate-300 text-sm leading-relaxed my-2">{children}</p>,
  ul: ({ children, className }) => (
    <ul className={`${className?.includes('contains-task-list') ? 'list-none' : 'list-disc'} pl-5 space-y-1 text-slate-300 text-sm my-2`}>{children}</ul>
  ),
  ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1 text-slate-300 text-sm my-2">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  input: ({ type, checked }) =>
    type === 'checkbox' ? <input type="checkbox" checked={!!checked} readOnly disabled className="mr-2 accent-blue-500 align-middle" /> : null,
  strong: ({ children }) => <strong className="text-white font-semibold">{children}</strong>,
  em: ({ children }) => <em className="text-slate-200">{children}</em>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-400 underline hover:text-blue-300">{children}</a>
  ),
  blockquote: ({ children }) => <blockquote className="border-l-4 border-blue-500 pl-4 italic text-slate-400 text-sm my-3">{children}</blockquote>,
  hr: () => <hr className="border-slate-700 my-4" />,
  pre: ({ children }) => <pre className="bg-slate-950 rounded-lg p-4 text-xs text-green-300 overflow-x-auto my-3">{children}</pre>,
  code: ({ children, className }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="bg-slate-700 px-1.5 py-0.5 rounded text-xs text-green-300">{children}</code>
    ),
  table: ({ children }) => (
    <div className="overflow-x-auto my-4">
      <table className="w-full text-xs border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-slate-800">{children}</thead>,
  tr: ({ children }) => <tr className="even:bg-slate-800/50">{children}</tr>,
  th: ({ children }) => <th className="border border-slate-600 px-3 py-2 text-left text-slate-300 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border border-slate-700 px-3 py-2 text-slate-300 align-top">{children}</td>,
};

export default function Markdown({ content }: { content: string }) {
  return (
    <div className="space-y-1">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
