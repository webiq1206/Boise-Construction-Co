"use client";

import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Section } from "@/components/marketing/Section";
import { familyButtonClass } from "@/components/family/Button";
import { HOMEPAGE_FAQS, INITIAL_FAQ_COUNT } from "@/shared/homepageFaqs";

export { HOMEPAGE_FAQS };

/**
 * Common questions.
 *
 * WAS a centred heading over a single 768px accordion with 14px sans-serif
 * questions - a footnote where the page needs its last, best reassurance.
 *
 * NOW the parent site's FAQ arrangement: heading and intro in the left column,
 * the accordion in the right. Questions are set in the serif at h4 scale so
 * they read as questions a person asked, not as menu items, and the answer
 * opens beneath in body type. The accordion itself is unchanged - it already
 * handles keyboard and screen-reader behaviour correctly and there was no
 * reason to rebuild that.
 */
export function FAQSection({ faqs = HOMEPAGE_FAQS }: { faqs?: typeof HOMEPAGE_FAQS }) {
  const [showAll, setShowAll] = useState(false);
  // Every question is rendered so the full answers ship in the HTML; the ones past
  // the initial count are only hidden until "Show all" is pressed.
  const visibleFaqs = faqs;

  return (
    <Section id="faq" surface="bone" spacing="xl" edge>
      <div className="ed-shell">
        <div className="ed-split ed-split-narrow">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="ed-eyebrow">Common questions</p>
            <h2 className="ed-h2 ed-statement">
              Straight answers to the questions that{" "}
              <em className="not-italic" style={{ color: "var(--ed-accent)" }}>
                matter
              </em>
            </h2>
          </div>

          <div>
            <Accordion
              type="single"
              collapsible
              className="w-full border-t"
              style={{ borderColor: "var(--ed-line)" }}
            >
              {visibleFaqs.map((faq, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  className={i >= INITIAL_FAQ_COUNT && !showAll ? "hidden" : "border-0 border-b"}
                  style={{ borderColor: "var(--ed-line)" }}
                >
                  <AccordionTrigger className="ed-h4 py-6 text-left hover:no-underline [&[data-state=open]]:underline [&[data-state=open]]:underline-offset-4">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="ed-body pb-7 text-[0.9375rem]">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            {!showAll && faqs.length > INITIAL_FAQ_COUNT && (
              <div className="mt-8">
                <button type="button" className={familyButtonClass({ variant: "secondary", size: "lg" })} onClick={() => setShowAll(true)}>
                  Show all {faqs.length} questions
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
