import katex from "katex";
import type { ReactNode } from "react";

interface MathSegment {
  type: "text" | "bold" | "inline-math" | "display-math";
  value: string;
}

const TOKEN_PATTERN = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|\*\*([^*]+?)\*\*/g;

/**
 * Splits prose containing $$...$$, $...$, and **...** into renderable tokens.
 */
function tokenizeMathText(input: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", value: input.slice(lastIndex, index) });
    }

    if (match[1] !== undefined) {
      segments.push({ type: "display-math", value: match[1].trim() });
    } else if (match[2] !== undefined) {
      segments.push({ type: "inline-math", value: match[2].trim() });
    } else if (match[3] !== undefined) {
      segments.push({ type: "bold", value: match[3] });
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: "text", value: input.slice(lastIndex) });
  }

  return segments;
}

function renderKatexHtml(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, {
    displayMode,
    output: "html",
    throwOnError: false,
    strict: false,
  });
}

/**
 * Renders Indonesian prose mixed with inline ($...$), display ($$...$$) LaTeX, and **bold** text.
 */
export function MathText({ text, className }: { text: string; className?: string }) {
  const segments = tokenizeMathText(text);

  const nodes: ReactNode[] = segments.map((segment, index) => {
    if (segment.type === "text") {
      return <span key={index}>{segment.value}</span>;
    }
    if (segment.type === "bold") {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {segment.value}
        </strong>
      );
    }
    if (segment.type === "inline-math") {
      return (
        <span
          key={index}
          className="inline-block align-middle"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(segment.value, false) }}
        />
      );
    }
    return (
      <div
        key={index}
        className="my-3 overflow-x-auto rounded-lg border border-purple-400/25 bg-muted/60 px-4 py-3 text-center"
        dangerouslySetInnerHTML={{ __html: renderKatexHtml(segment.value, true) }}
      />
    );
  });

  return className ? <span className={className}>{nodes}</span> : <>{nodes}</>;
}
