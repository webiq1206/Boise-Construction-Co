import { JsonLd } from './JsonLd';
import { generateHomePageSchemaGraph } from '@/lib/schema';
import { HOMEPAGE_FAQS, INITIAL_FAQ_COUNT } from '@/shared/homepageFaqs';
import { liveCopy } from '@/server/publishedRanges';

export async function HomePageSchema() {
  const faqs = await liveCopy(HOMEPAGE_FAQS);
  return (
    <JsonLd
      data={generateHomePageSchemaGraph(
        // Only the FAQs rendered by default belong in the schema - the rest
        // aren't in the page's HTML until "Show all" is clicked, and marking
        // up content that isn't actually there risks a rich-result rejection.
        faqs.slice(0, INITIAL_FAQ_COUNT).map((f) => ({ question: f.q, answer: f.a })),
      )}
    />
  );
}
