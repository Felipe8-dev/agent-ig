import { BOT_TEMPLATE } from "@/lib/bot-template";

// The blank document people fill in to create a bot from a file.
export function GET() {
  return new Response(BOT_TEMPLATE, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": 'attachment; filename="plantilla-bot-agentig.md"',
    },
  });
}
