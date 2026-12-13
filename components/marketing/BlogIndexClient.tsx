"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { PenLine, Search, X } from "lucide-react";
import { FamilyButton, familyButtonClass } from "@/components/family/Button";
import { Section } from "@/components/marketing/Section";
import { BlogCard, type BlogCardPost } from "@/components/marketing/BlogCard";
import { Chip } from "@/components/marketing/Chip";
import {
  CONTENT_HUBS,
  categoryHubPath,
  isCategoryHubIndexable,
} from "@/shared/contentHubs";
import { trackEvent } from "@/lib/analytics";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    // Publication dates are calendar days. Keep the server and Boise browser on the same day.
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Posts arrive as card summaries from the server page (toBlogCardPost). This
 * component used to import BLOG_POSTS itself, which shipped every article body
 * (about 565 KB of script) to the browser, and desktop headers prefetch /blog
 * from every page.
 */
export function BlogIndexClient({ posts }: { posts: BlogCardPost[] }) {
  const sortedPosts = useMemo(
    () =>
      [...posts].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      ),
    [posts]
  );

  const indexableHubs = useMemo(
    () =>
      [...CONTENT_HUBS]
        .sort((a, b) => a.priorityTier - b.priorityTier)
        .filter((hub) => {
          const count = sortedPosts.filter((p) => p.hubSlug === hub.hubSlug).length;
          return count > 0 && isCategoryHubIndexable(hub.hubSlug, count);
        }),
    [sortedPosts],
  );

  const [activeHub, setActiveHub] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  /* Debounced search analytics: the query text is content search terms, not
     personal data, but only settled queries (600ms idle, 2+ chars) are worth
     an event. */
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const q = query.trim();
    if (q.length < 2) return;
    searchTimerRef.current = setTimeout(() => {
      trackEvent("resource_searched", { query: q.slice(0, 60).toLowerCase() });
    }, 600);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [query]);

  const byHub = activeHub
    ? sortedPosts.filter((p) => p.hubSlug === activeHub)
    : sortedPosts;

  const q = query.trim().toLowerCase();
  const filtered =
    q.length < 2
      ? byHub
      : byHub.filter((p) =>
          [p.title, p.excerpt, ...(p.tags ?? [])]
            .join(" ")
            .toLowerCase()
            .includes(q),
        );

  const activeHubMeta = activeHub
    ? CONTENT_HUBS.find((h) => h.hubSlug === activeHub)
    : undefined;

  const [featured, ...rest] = filtered;

  return (
    <div className="flex flex-col ">
      <Section spacing="default" className="pt-10 md:pt-12">
        <div className="container px-4">
          <div className="max-w-6xl mx-auto">
            {sortedPosts.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-24 space-y-6">
                <div className="rounded-full bg-muted p-6">
                  <PenLine className="h-10 w-10 text-muted-foreground" />
                </div>
                <h2 className="text-2xl font-serif text-foreground">Articles coming soon</h2>
                <p className="text-muted-foreground max-w-md">
                  We&apos;re writing in-depth guides on budgeting, timelines, and more.
                </p>
                <FamilyButton href="/" variant="primary" size="lg">
                  Back to home
                </FamilyButton>
              </div>
            ) : (
              <>
                {/* Search: text-base = 16px so iOS doesn't zoom the field. */}
                <div className="relative max-w-md mx-auto mb-5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search articles..."
                    aria-label="Search articles"
                    className="h-11 w-full rounded-sm border border-border bg-input pl-9 pr-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
                    data-testid="input-blog-search"
                    // Server HTML carries the mask the beforeInteractive Clarity
                    // masker adds, so hydration sees matching attributes.
                    data-clarity-mask="True"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                      data-testid="button-blog-search-clear"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {indexableHubs.length >= 2 && (
                  <div className="flex flex-wrap gap-2 justify-center mb-6">
                    <Chip
                      active={!activeHub}
                      onClick={() => {
                        setActiveHub(null);
                        trackEvent("resource_filtered", { topic: "all" });
                      }}
                    >
                      All topics
                    </Chip>
                    {indexableHubs.map((hub) => (
                      <Chip
                        key={hub.hubSlug}
                        active={activeHub === hub.hubSlug}
                        onClick={() => {
                          setActiveHub(hub.hubSlug);
                          trackEvent("resource_filtered", { topic: hub.hubSlug });
                        }}
                      >
                        {hub.title}
                      </Chip>
                    ))}
                  </div>
                )}

                {activeHubMeta && (
                  <p className="text-center text-sm text-muted-foreground mb-10 max-w-xl mx-auto">
                    Showing articles in{' '}
                    <span className="text-foreground">{activeHubMeta.title}</span>.{' '}
                    <Link
                      href={categoryHubPath(activeHubMeta.hubSlug)}
                      className="text-accent-legible hover:underline"
                    >
                      View topic hub
                    </Link>
                  </p>
                )}

                {filtered.length === 0 && (
                  <div
                    className="text-center py-16 space-y-4"
                    data-testid="blog-search-empty"
                  >
                    <p className="text-foreground">
                      No articles match{q.length >= 2 ? ` "${query.trim()}"` : ""}
                      {activeHub ? " in this topic" : ""}.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Try a different phrase, or browse everything.
                    </p>
                    <button
                      type="button"
                      className={familyButtonClass({ variant: "secondary", size: "lg" })}
                      onClick={() => {
                        setQuery("");
                        setActiveHub(null);
                      }}
                      data-testid="button-blog-search-reset"
                    >
                      Show all articles
                    </button>
                  </div>
                )}

                {featured && (
                  <div className="mb-10">
                    <BlogCard post={featured} featured formatDate={formatDate} />
                  </div>
                )}

                {rest.length > 0 && (
                  <>
                    {featured && (
                      <div role="presentation" className="border-t border-border/60 mb-10" />
                    )}
                    <div className="ed-cards-3 gap-6">
                      {rest.map((post) => (
                        <BlogCard key={post.slug} post={post} formatDate={formatDate} />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </Section>
    </div>
  );
}
