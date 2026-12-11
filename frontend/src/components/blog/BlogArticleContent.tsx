import type { ReactNode } from "react";

type HighlightColor = "yellow" | "blue" | "green" | "rose" | "violet";

const highlightClasses: Record<HighlightColor, string> = {
  yellow: "bg-yellow-200 text-yellow-950",
  blue: "bg-sky-200 text-sky-950",
  green: "bg-emerald-200 text-emerald-950",
  rose: "bg-rose-200 text-rose-950",
  violet: "bg-violet-200 text-violet-950",
};

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /\{\{highlight:(yellow|blue|green|rose|violet)\}\}([\s\S]*?)\{\{\/highlight\}\}|\*\*([\s\S]+?)\*\*/g;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) {
      nodes.push(text.slice(cursor, match.index));
    }

    const tokenKey = `${keyPrefix}-${tokenIndex++}`;
    if (match[2] !== undefined) {
      const color = match[1] as HighlightColor;
      nodes.push(
        <mark key={tokenKey} className={`rounded px-1 py-0.5 ${highlightClasses[color]}`}>
          {renderInline(match[2], tokenKey)}
        </mark>,
      );
    } else {
      nodes.push(<strong key={tokenKey} className="font-bold text-slate-950">{match[3]}</strong>);
    }
    cursor = pattern.lastIndex;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export default function BlogArticleContent({ content }: { content: string | null | undefined }) {
  const lines = (content ?? "").split(/\r?\n/);

  return (
    <div className="space-y-4 text-base leading-8 text-slate-700 sm:text-lg">
      {lines.map((line, index) => {
        if (!line.trim()) return null;
        if (line.startsWith("## ")) {
          return <h2 key={index} className="pt-4 text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-3xl">{renderInline(line.slice(3), `line-${index}`)}</h2>;
        }
        if (line.startsWith("### ")) {
          return <h3 key={index} className="pt-2 text-xl font-bold leading-snug text-slate-950 sm:text-2xl">{renderInline(line.slice(4), `line-${index}`)}</h3>;
        }
        return <p key={index}>{renderInline(line, `line-${index}`)}</p>;
      })}
    </div>
  );
}
