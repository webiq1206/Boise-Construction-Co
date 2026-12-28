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
import type { BlogPostData } from '@/shared/blogContent';
import { getBlogPostsByHub } from '@/shared/blogContent';
import { getArticleInlineFigures,getBlogHeroImage,getBlogImageAlt,isCostRelatedContent } from '@/shared/blogImages';
import {
categoryHubPath,
getHubBySlug,
getHubPillarSlug,
guidePath,
isCategoryHubIndexable,
} from '@/shared/contentHubs';
import { getResourcesForBlog } from '@/shared/guideResources';
import { ArrowRight,BookOpen,Tag } from 'lucide-react';
import Link from 'next/link';
import { ArticleSidebar } from './ArticleSidebar';
import { BlogEndCta } from './BlogEndCta';
import { BlogHeroBanner } from './BlogHeroBanner';
import { Chip } from './Chip';
import { GuideContentBlocks,GuideJumpChips } from './GuideContentBlocks';
import { GuideResourceDownloads } from './GuideResourceDownloads';
import { InlineEstimateCTA } from './InlineEstimateCTA';
import { RelatedPostCards } from './RelatedPostCards';
import { Section } from './Section';
import { ProjectReading } from './ProjectReading';
import { SectionedArticle } from './SectionedArticle';

interface BlogPostLayoutProps {
  post: BlogPostData;
  formatDate: (date: string) => string;
}

export function BlogPostLayout({ post, formatDate }: BlogPostLayoutProps) {
  const heroImage = getBlogHeroImage(post.slug, post.heroImage);
  const heroAlt = getBlogImageAlt(post.slug);
  const blogPath = `/blog/${post.slug}`;
  const hub = getHubBySlug(post.hubSlug);
  const contentWithIds = injectHeadingIds(post.content);
  const tocHeadings = extractHeadingsFromHtml(contentWithIds);
  const readingTime = estimateReadingTime(countSubstantiveWords(post.content));
  const hubPosts = getBlogPostsByHub(post.hubSlug);
  const pillarSlug = getHubPillarSlug(post.hubSlug);
  const resources = getResourcesForBlog(post.slug);
  const showInlineEstimate = isCostRelatedContent(post.slug, post.hubSlug);
  const inlineFigures = getArticleInlineFigures(
    post.slug,
    tocHeadings.length,
    post.hubSlug,
  );

  return (
    <div className="flex flex-col ">

      <Section spacing="sm" className="pt-8 md:pt-10 pb-0">
        <div className="container px-4 max-w-6xl mx-auto">
          <Breadcrumbs
            items={[
              { name: 'Home', href: '/' },
              { name: 'Blog', href: '/blog' },
              ...(hub && isCategoryHubIndexable(post.hubSlug, hubPosts.length)
                ? [{ name: hub.categoryLabel ?? hub.title, href: categoryHubPath(post.hubSlug) }]
                : []),
              { name: post.title },
            ]}
          />

          <header className="interior-article-header lx-article-header">
            <p className="lx-cat">{hub?.categoryLabel ?? post.category}</p>
            <h1 className="text-3xl md:text-4xl lg:text-[2.75rem] font-serif tracking-tight text-foreground mb-4">
              {post.title}
            </h1>
            <p className="text-lg text-muted-foreground mb-5 max-w-2xl">{post.excerpt}</p>
            <p className="lx-meta">
              <span>{formatDate(post.publishedAt)}</span>
              <span>{readingTime} min read</span>
              <a href={CONTENT_AUTHOR.url} rel="author noopener" data-testid="article-byline">{CONTENT_AUTHOR.byline}</a>
            </p>
          </header><BlogHeroBanner src={heroImage} alt={heroAlt} priority/>

          <GuideJumpChips headings={tocHeadings} />

          <div className="interior-article-grid">
            <div className="flex-1 min-w-0 w-full">
              <GuideContentBlocks quickAnswer={post.quickAnswer} keyTakeaways={post.keyTakeaways}>
                <ProjectReading path={blogPath} />
                <SectionedArticle
                  html={contentWithIds}
                  testId="blog-content"
                  inlineFigures={inlineFigures}
                />

                {showInlineEstimate && <InlineEstimateCTA />}

                <GuideResourceDownloads resources={resources} />

                {hub && pillarSlug && (
                  <div className="rounded-lg border border-accent/20 bg-accent/5 p-5 md:p-6 mt-10">
                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="h-5 w-5 text-accent-legible" />
                      <p className="text-sm font-normal">Part of a larger guide</p>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      This article goes deep on one topic. Start with the overview if you have not
                      read it yet.
                    </p>
                    <Link
                      href={guidePath(pillarSlug)}
                      className="lx-touch text-sm text-accent-legible hover:underline inline-flex items-center font-normal"
                    >
                      {hub.title}
                      <ArrowRight className="ml-1 h-4 w-4" />
                    </Link>
                    {isCategoryHubIndexable(post.hubSlug, hubPosts.length) && (
                      <>
                        <span className="text-muted-foreground mx-2">·</span>
                        <Link
                          href={categoryHubPath(post.hubSlug)}
                          className="text-sm text-muted-foreground hover:text-accent-legible hover:underline"
                        >
                          All articles in this topic
                        </Link>
                      </>
                    )}
                  </div>
                )}

              </GuideContentBlocks>

              {post.faqs && post.faqs.length > 0 && (
                <section className="mt-12 pt-8 border-t border-border" data-testid="blog-faqs">
                  <p className="text-xs font-normal uppercase tracking-wider text-muted-foreground mb-3">
                    Common questions
                  </p>
                  <h2 className="text-xl md:text-2xl font-serif tracking-tight text-foreground mb-6">
                    Frequently asked questions
                  </h2>
                  <Accordion type="single" collapsible className="w-full">
                    {post.faqs.map((faq, i) => (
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

              {!post.content.includes('/services/custom-home-builder') && (
                <p className="mt-8 text-sm leading-relaxed">
                  <Link href="/services/custom-home-builder" className="underline underline-offset-2">
                    Custom home builder
                  </Link>{' '}
                  for a home drawn around your lot, your budget, and how you live.
                </p>
              )}

              {post.tags && post.tags.length > 0 && (
                <div className="mt-10 pt-8 border-t border-border lg:hidden">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    {Array.from(new Set(post.tags)).map((tag) => (
                      <Chip key={tag}>{tag}</Chip>
                    ))}
                  </div>
                </div>
              )}

            </div>

            <aside className="article-rail hidden lg:block w-72 xl:w-80 flex-shrink-0 sticky top-24 self-start">
              <ArticleSidebar
                tocHeadings={tocHeadings}
                ctaDescription="See what your project might cost with a preliminary Treasure Valley planning range."
              />
              {post.tags && post.tags.length > 0 && (
                <div className="mt-6 rounded-lg border border-border p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <h3 className="font-normal text-sm">Topics</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(new Set(post.tags)).map((tag) => (
                      <Chip key={tag}>{tag}</Chip>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </Section>

      <Section spacing="sm" divider>
        <div className="container px-4 max-w-6xl mx-auto">
          <RelatedPostCards path={blogPath} pageImages={[heroImage, ...inlineFigures.map((figure) => figure.src)]} />
        </div>
      </Section>

      <BlogEndCta />
    </div>
  );
}
