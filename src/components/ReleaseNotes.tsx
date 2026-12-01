import { Fragment, useMemo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders the release-notes markdown we write into version.json (headings, bullet
 * lists, inline `code` and **bold**) as formatted text. Deliberately not a general
 * markdown parser: the notes are ours, and a hand-rolled subset keeps raw HTML out
 * without adding a dependency.
 */
export function ReleaseNotes({ markdown, className }: { markdown: string; className?: string }) {
  const blocks = useMemo(() => parseBlocks(markdown), [markdown]);
  return (
    <div className={cn("max-h-48 overflow-y-auto text-sm text-muted-foreground", className)}>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <h3
              key={index}
              className={cn("text-xs font-semibold uppercase tracking-wide text-foreground", index === 0 ? "mt-0" : "mt-3")}
            >
              {inline(block.text)}
            </h3>
          );
        }
        if (block.type === "list") {
          return (
            <ul key={index} className="mt-1.5 list-disc space-y-1 pl-4 marker:text-muted-foreground/60">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{inline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className={index === 0 ? "mt-0" : "mt-1.5"}>
            {inline(block.text)}
          </p>
        );
      })}
    </div>
  );
}

type Block = { type: "heading"; text: string } | { type: "list"; items: string[] } | { type: "paragraph"; text: string };

function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  let list: string[] | null = null;
  const flushList = () => {
    if (list && list.length) blocks.push({ type: "list", items: list });
    list = null;
  };
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushList();
      blocks.push({ type: "heading", text: heading[2].trim() });
      continue;
    }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (bullet) {
      if (!list) list = [];
      list.push(bullet[1].trim());
      continue;
    }
    if (!line.trim()) {
      flushList();
      continue;
    }
    flushList();
    const previous = blocks[blocks.length - 1];
    if (previous && previous.type === "paragraph") previous.text += ` ${line.trim()}`;
    else blocks.push({ type: "paragraph", text: line.trim() });
  }
  flushList();
  return blocks;
}

/** Inline `code` and **bold**; everything else is plain text (no HTML is ever emitted). */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-medium text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part ? <Fragment key={index}>{part}</Fragment> : null;
  });
}
