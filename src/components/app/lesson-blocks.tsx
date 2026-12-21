// Renders the lesson content blocks produced by the content converter.
// Inline text is limited to <strong>/<em>/<code> (enforced at validation);
// this renderer maps those tags to React elements without dangerouslySetInnerHTML.

import Image from "next/image";
import { ContentBlock } from "@/content/types";

function Inline({ text }: { text: string }) {
  // Split on whitelisted inline tags and map them to elements.
  const parts: React.ReactNode[] = [];
  const re = /<(strong|em|code)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const inner = m[2];
    const Tag = m[1] === "strong" ? "strong" : m[1] === "em" ? "em" : "code";
    parts.push(<Tag key={key++}>{inner}</Tag>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function LessonBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="lesson-inline space-y-5">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading":
            if (block.level === 2) {
              return <h2 key={i} className="mt-8 text-2xl font-bold tracking-tight first:mt-0">{block.text}</h2>;
            }
            if (block.level === 3) {
              return <h3 key={i} className="mt-6 text-xl font-semibold">{block.text}</h3>;
            }
            return <h4 key={i} className="mt-5 text-lg font-semibold">{block.text}</h4>;
          case "paragraph":
            return (
              <p key={i} className="leading-relaxed">
                <Inline text={block.text} />
              </p>
            );
          case "list":
            return block.ordered ? (
              <ol key={i} className="ml-5 list-decimal space-y-1.5">
                {block.items.map((item, j) => (
                  <li key={j}><Inline text={item} /></li>
                ))}
              </ol>
            ) : (
              <ul key={i} className="ml-5 list-disc space-y-1.5">
                {block.items.map((item, j) => (
                  <li key={j}><Inline text={item} /></li>
                ))}
              </ul>
            );
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-xl border border-border/60">
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className={r % 2 === 0 ? "bg-muted/40" : ""}>
                        {row.map((cell, c) => (
                          <td key={c} className="border-b border-border/50 px-3 py-2 align-top last:border-r-0">
                            <Inline text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "callout":
            return (
              <div key={i} className="rounded-xl border border-primary/30 bg-primary/5 p-5">
                <p className="font-semibold text-primary">{block.title}</p>
                <dl className="mt-3 space-y-3">
                  {block.entries.map((entry, j) => (
                    <div key={j}>
                      <dt className="text-sm font-semibold">{entry.q}</dt>
                      <dd className="mt-0.5 text-sm text-muted-foreground"><Inline text={entry.a} /></dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          case "image":
            return (
              <figure key={i} className="overflow-hidden rounded-xl border border-border/60 bg-card">
                <Image
                  src={block.src}
                  alt={block.alt || "Book illustration"}
                  width={800}
                  height={520}
                  className="h-auto w-full"
                />
              </figure>
            );
          case "divider":
            return <hr key={i} className="border-border/60" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
