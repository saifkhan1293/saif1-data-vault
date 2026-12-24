import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CitationValue } from "@/components/saif1/citation-value";
import { useSession, getDriver, getCitation } from "@/lib/data-access";
import { formatLapTime, formatPosition } from "@/lib/format";
import { PageMotion } from "@/components/saif1/page-motion";
import { LoadingState, ErrorState } from "@/components/saif1/query-states";

export const Route = createFileRoute("/ask")({
  head: () => ({
    meta: [
      { title: "Ask SAIF1 — Coming Soon" },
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

// The example answer below reads a real persisted session (2024 Bahrain GP,
// round 1) rather than an invented number, so the evidence panel shows a
// genuine citation. The surrounding question/answer flow is still a static
// layout preview -- no question is actually answered by anything here.
const EXAMPLE_YEAR = 2024;
const EXAMPLE_ROUND = 1;
const EXAMPLE_SESSION_TYPE = "R" as const;
const EXAMPLE_DRIVER = "NOR";

function AskPage() {
  const [question, setQuestion] = useState("");
  const {
    data: session,
    isPending,
    isError,
    error,
  } = useSession(EXAMPLE_YEAR, EXAMPLE_ROUND, EXAMPLE_SESSION_TYPE);
  const driver = session ? getDriver(session, EXAMPLE_DRIVER) : undefined;
  const pace = session?.race_pace.representative_race_pace.find((p) => p.driver === EXAMPLE_DRIVER);
  const cite = session
    ? getCitation(session, EXAMPLE_DRIVER, "representative_race_pace")
    : undefined;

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
      {/* The mock-up is convincing enough to read as a working feature, which on a portfolio
          site misleads exactly the people worth not misleading. Blurred and inert, it still shows
          what the page will look like without pretending to be it. aria-hidden and inert keep it
          out of the accessibility tree and the tab order, so it cannot be read out or focused. */}
      <div className="relative mt-10">
        <div
          inert
          aria-hidden="true"
          className="pointer-events-none max-h-[34rem] select-none overflow-hidden opacity-45 blur-[7px] [mask-image:linear-gradient(to_bottom,black_60%,transparent)]"
        >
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
                  Reading race data
                </span>
                <span>
                  Checking pit stops
                </span>
                <span>
                  Verifying numbers
                </span>
              </div>
            </section>
            <section className="example-answer">
              <div className="answer-banner">
                EXAMPLE ANSWER · MOCK-UP ONLY
              </div>
              {isPending && <LoadingState label="Loading example evidence…" />}
              {isError && <ErrorState error={error} label="Couldn't load the example session" />}
              {driver && pace && cite && (
                <>
                  <p className="mt-6 text-lg leading-8">
                    {driver.full_name} finished P{formatPosition(driver.finish_position)} from P
                    {formatPosition(driver.grid_position)} on the grid, with a representative race pace
                    of{" "}
                    <CitationValue
                      citation={cite}
                      label={`${driver.full_name} representative race pace`}
                    >
                      {formatLapTime(pace.median_lap_time_s)}
                    </CitationValue>
                    .
                  </p>
                  <div className="mt-6 panel p-4">
                    <p className="text-sm font-semibold">Evidence checked</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {cite.used} usable laps · {cite.excluded} excluded · representative race pace
                      policy
                    </p>
                  </div>
                </>
              )}
              <p className="mt-6 flex items-center gap-2 text-xs font-semibold text-sample">
                THIS IS A STATIC LAYOUT EXAMPLE, NOT A REAL ANSWER
              </p>
            </section>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="text-center text-6xl font-black uppercase leading-[0.85] tracking-tighter drop-shadow-[0_2px_24px_rgba(0,0,0,0.9)] sm:text-7xl lg:text-8xl">
            Coming
            <br />
            soon
          </p>
        </div>
      </div>
    </PageMotion>
  );
}
