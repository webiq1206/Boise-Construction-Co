import { Breadcrumbs } from '@/components/Breadcrumbs';
import {
Accordion,
AccordionContent,
AccordionItem,
AccordionTrigger,
} from '@/components/ui/accordion';
import {
countSubstantiveWords,
estimateReadingTime,
extractHeadingsFromHtml,
injectHeadingIds,
} from '@/lib/content-utils';
import { CONTENT_AUTHOR } from '@/shared/authors';
import { getArticleInlineFigures,getBlogHeroImage,getBlogImageAlt,isCostRelatedContent } from '@/shared/blogImages';
import { CATEGORY_HUB_MIN_POSTS,categoryHubHref,getClustersForHub,getHubBySlug,guidePath } from '@/shared/contentHubs';
import type { GuidePageData } from '@/shared/guideContent';
import { getResourcesForGuide } from '@/shared/guideResources';
import {
ArrowRight,
BookOpen,
Tag,
} from 'lucide-react';
import Link from 'next/link';
import { ArticleSidebar } from './ArticleSidebar';
import { BlogEndCta } from './BlogEndCta';
import { BlogHeroBanner } from './BlogHeroBanner';
import { Chip } from './Chip';
import { GuideContentBlocks,GuideJumpChips } from './GuideContentBlocks';
import { GuideResourceDownloads } from './GuideResourceDownloads';
import { InlineEstimateCTA } from './InlineEstimateCTA';
import { RelatedPostCards } from './RelatedPostCards';
import { anchorCase } from '@/lib/anchorCase';
import { Section } from './Section';
import { SectionedArticle } from './SectionedArticle';
import { liveCopy } from '@/server/publishedRanges';

interface GuidePageLayoutProps {
  guide: GuidePageData;
  formatDate: (date: string) => string;
}

export async function GuidePageLayout({ guide, formatDate }: GuidePageLayoutProps) {
  guide = await liveCopy(guide);
  const hub = getHubBySlug(guide.hubSlug);
  const heroImage = getBlogHeroImage(guide.slug, guide.heroImage);
  const heroAlt = getBlogImageAlt(guide.slug);
  const guideUrl = guidePath(guide.slug);
  const contentWithIds = injectHeadingIds(guide.content);
  const tocHeadings = extractHeadingsFromHtml(contentWithIds);
  const readingTime = estimateReadingTime(countSubstantiveWords(guide.content));
  const publishedClusters = getClustersForHub(guide.hubSlug, true);
  const resources = getResourcesForGuide(guide.slug);
  const showInlineEstimate = isCostRelatedContent(guide.slug, guide.hubSlug);
  const inlineFigures = getArticleInlineFigures(
    guide.slug,
    tocHeadings.length,
    guide.hubSlug,
  );

  return (
    <div className="flex flex-col ">

      <Section spacing="sm" className="pt-8 md:pt-10 pb-0">
        <div className="container px-4 max-w-6xl mx-auto">
          <Breadcrumbs
            items={[
              { name: 'Home', href: '/' },
              { name: 'Guides', href: '/guides' },
              { name: guide.title },
            ]}
          />

          <header className="interior-article-header lx-article-header">
            {hub && <p className="lx-cat">{hub.categoryLabel}</p>}
            <h1 className="text-3xl md:text-4xl lg:text-[2.75rem] font-serif tracking-tight text-foreground mb-4">
              {guide.title}
            </h1>
            <p className="text-lg text-muted-foreground mb-5 max-w-2xl">{guide.excerpt}</p>
            <p className="lx-meta">
              <span>{formatDate(guide.publishedAt)}</span>
              <span>{readingTime} min read</span>
              <a href={CONTENT_AUTHOR.url} rel="author noopener" data-testid="article-byline">{CONTENT_AUTHOR.byline}</a>
            </p>
          </header><BlogHeroBanner src={heroImage} alt={heroAlt} priority/>

          <GuideJumpChips headings={tocHeadings} />

          <div className="interior-article-grid">
            <div className="flex-1 min-w-0 w-full">
              <GuideContentBlocks
                quickAnswer={guide.quickAnswer}
                keyTakeaways={guide.keyTakeaways}
              >
                {/* The guide itself leads - always fully visible, never collapsed. */}
                <SectionedArticle
                  html={contentWithIds}
                  testId="guide-content"
                  forceExpanded
                  inlineFigures={inlineFigures}
                />

                {showInlineEstimate && <InlineEstimateCTA />}

                {publishedClusters.length > 0 && (
                  <div
                    className="rounded-xl border border-accent/20 bg-accent/5 p-5 md:p-6 mt-12"
                    data-testid="guide-cluster-links"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <BookOpen className="h-5 w-5 text-accent-legible" />
                      <h2 className="text-base font-normal text-foreground">Go deeper on specific topics</h2>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      In-depth articles that expand on the sections above.
                    </p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {publishedClusters.slice(0, 8).map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/blog/${c.slug}`}
                            className="lx-touch text-sm text-accent-legible hover:underline inline-flex items-center"
                          >
                            {anchorCase(c.title)}
                            <ArrowRight className="ml-1 h-3 w-3 shrink-0" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {publishedClusters.length >= CATEGORY_HUB_MIN_POSTS && hub && (
                      <Link
                        href={categoryHubHref(guide.hubSlug)}
                        className="lx-touch inline-flex items-center text-sm text-muted-foreground hover:text-foreground mt-4"
                      >
                        View all in {hub.title}
                        <ArrowRight className="ml-1 h-4 w-4" />
                      </Link>
                    )}
                  </div>
                )}

                <GuideResourceDownloads resources={resources} />
              </GuideContentBlocks>

              {guide.faqs.length > 0 && (
                <section className="mt-12 pt-8 border-t border-border" data-testid="guide-faqs">
                  <p className="text-xs font-normal uppercase tracking-wider text-muted-foreground mb-3">
                    Common questions
                  </p>
                  <h2 className="text-xl md:text-2xl font-serif tracking-tight text-foreground mb-6">
                    Frequently asked questions
                  </h2>
                  <Accordion type="single" collapsible className="w-full">
                    {guide.faqs.map((faq, i) => (
                      <AccordionItem
                        key={faq.question}
                        value={`faq-${i}`}
                        className="border-0 border-t border-border"
                      >
                        <AccordionTrigger className="text-left py-5 hover:no-underline font-sans font-normal text-sm text-foreground">
                          {faq.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-sm leading-relaxed pb-6 text-muted-foreground">
                          {faq.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>
              )}

              {guide.tags && guide.tags.length > 0 && (
                <div className="mt-10 pt-8 border-t border-border">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    {Array.from(new Set(guide.tags)).map((tag) => (
                      <Chip key={tag}>{tag}</Chip>
                    ))}
                  </div>
                </div>
              )}

            </div>

            <aside className="article-rail hidden lg:block w-72 xl:w-80 flex-shrink-0 sticky top-24 self-start">
              <ArticleSidebar tocHeadings={tocHeadings} />
            </aside>
          </div>
        </div>
      </Section>

      <Section spacing="sm" divider>
        <div className="container px-4 max-w-6xl mx-auto">
          <RelatedPostCards path={guideUrl} limit={8} pageImages={[heroImage, ...inlineFigures.map((figure) => figure.src)]} />
        </div>
      </Section>

      <BlogEndCta />
    </div>
  );
}
