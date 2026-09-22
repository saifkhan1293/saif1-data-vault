import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Bot, Database, SearchCheck, Sparkles, TimerReset } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CitationValue } from "@/components/saif1/citation-value";
import { dataAccess } from "@/lib/data-access";
import { PageMotion } from "@/components/saif1/page-motion";
export const Route = createFileRoute("/ask")({
  head: () => ({
    meta: [
      { title: "Ask SAIF1 — Race Data Questions" },
      {
        name: "description",
        content: "Preview how SAIF1 will answer race questions with transparent evidence.",
      },
      { property: "og:title", content: "Ask SAIF1 — Race Data Questions" },
      { property: "og:description", content: "A UI preview of evidence-backed race questions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AskPage,
});
const examples = [
  "Who had the strongest race pace?",
  "Did Norris benefit from the safety car?",
  "Which tyre compound was fastest?",
];
function AskPage() {
  const [question, setQuestion] = useState("");
  const cite = dataAccess.getCitation("NOR");
  return (
    <PageMotion className="page-width py-12 pb-20">
      <div className="max-w-3xl">
        <span className="sample-badge">UI PREVIEW · NO BACKEND</span>
        <h1 className="display-title mt-5">Ask the race data.</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Questions will be answered from session files, with every claim linked to the evidence
          behind it.
        </p>
      </div>
      <div className="ask-box mt-10">
        <label htmlFor="question" className="sr-only">
          Question about the race
        </label>
        <input
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about pace, tyres, strategy, or exclusions…"
        />
        <Button aria-label="Submit question" disabled>
          <ArrowRight />
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {examples.map((x) => (
          <Button key={x} variant="instrument" size="sm" onClick={() => setQuestion(x)}>
            {x}
          </Button>
        ))}
      </div>
      <div className="mt-12 grid gap-6 lg:grid-cols-[.7fr_1.3fr]">
        <section className="panel p-6">
          <p className="eyebrow">STAGED THINKING PREVIEW</p>
          <div className="thinking-steps">
            <span>
              <Database /> Reading race data
            </span>
            <span>
              <TimerReset /> Checking pit stops
            </span>
            <span>
              <SearchCheck /> Verifying numbers
            </span>
          </div>
        </section>
        <section className="example-answer">
          <div className="answer-banner">
            <Bot /> EXAMPLE ANSWER · MOCK-UP ONLY
          </div>
          <p className="mt-6 text-lg leading-8">
            Norris gained two positions from the grid and recorded the second-fastest representative
            pace at{" "}
            <CitationValue citation={cite} label="Norris representative race pace">
              1:21.973
            </CitationValue>
            ,{" "}
            <CitationValue citation={cite} label="Norris gap to fastest">
              0.131s
            </CitationValue>{" "}
            behind the fastest sample.
          </p>
          <div className="mt-6 panel p-4">
            <p className="text-sm font-semibold">Evidence checked</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {cite.used} usable laps · {cite.excluded} excluded · {cite.policy.toLowerCase()}{" "}
              policy
            </p>
          </div>
          <p className="mt-6 flex items-center gap-2 text-xs font-semibold text-sample">
            <Sparkles /> THIS IS A STATIC LAYOUT EXAMPLE, NOT A REAL ANSWER
          </p>
        </section>
      </div>
    </PageMotion>
  );
}
