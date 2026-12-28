import { projectReading } from "@/lib/project-reading";
import ProjectNextStep from "@/components/ProjectNextStep";
import { SERVICE_SCENES } from '@/shared/serviceSceneImages';
import { InteriorPage } from '@/components/approved/InteriorLayout';
import { JsonLd } from '@/components/seo/JsonLd';
import {
LandingPageTemplate,
type LandingSection,
} from '@/components/seo/LandingPageTemplate';
import { withBrandPageMetadata } from '@/lib/brand-page-metadata';
import {
landingBreadcrumbs,
landingFAQSchema,
landingServiceSchema
} from '@/lib/landing-schema';
import { buildPageMetadata,isCityServiceNoindex } from '@/lib/page-metadata';
import { serviceCityHeadingName,serviceNameInSentence } from '@/lib/seo';
import { generateSpeakableSchema } from '@/lib/schema';
import { SERVICE_SLUGS,getServiceBySlug,servicePath } from '@/lib/seo-routes';
import { SERVICE_AREA_CITIES,SERVICE_AREA_LINE,serviceLabel } from '@/shared/contentData';
import { getFeaturedGalleryProject } from '@/shared/galleryData';
import { getScopeSplitSection,SERVICE_SEO_CONTENT } from '@/shared/seoContent';
import { getServiceImageSet } from '@/shared/serviceBackgrounds';
import { servicePrimaryAction } from '@/shared/instantEstimate';
import { CONSTRUCTION_IMAGES } from '@/shared/siteImages';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
) {
  const params = await props.params;
  const service = getServiceBySlug(params.slug);
  if (!service) return {};
  return withBrandPageMetadata(await (buildPageMetadata({
    kind: 'service',
    serviceName: service.name,
    serviceSlug: service.slug,
    path: servicePath(service.slug),
  })), "/services/[slug]");
}

export default async function ServicePage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const service = getServiceBySlug(params.slug);
  const content = SERVICE_SEO_CONTENT[params.slug];
  if (!service || !content) notFound();

  const path = servicePath(service.slug);
  const reading = projectReading[path];
  const faqs = content.faqs;
  const images = getServiceImageSet(service.slug);
  const featuredProject = getFeaturedGalleryProject(service.slug);
  const serviceLC = serviceNameInSentence(service.name);
  const isAddition = service.slug === 'home-additions';
  /** The addition quote request keeps its project intent; it is now the secondary path to a person. */
  const quoteHref = isAddition ? '/estimate?project=addition&service=home-additions' : '/estimate';
  /**
   * Owner decision, 13 November 2026: a service the family estimator prices opens it on that
   * project ("Get an instant estimate"). The others keep "Request a quote": a visitor is never
   * sent to an estimator that cannot price their project (shared/instantEstimate.ts).
   */
  const primaryAction = servicePrimaryAction(service.slug, quoteHref);
  /** Name used where the page links its city pages ("Detached ADUs & Guest Houses in Boise"). */
  const cityPageName = serviceCityHeadingName(service);

  /* Cost guidance is no longer one of the long-form sections: it renders as
     the template's dedicated cost-and-timeline band directly after the hero,
     where the visitor's first question gets answered first. */
  const costGuidance = content.costGuidance
    ? {
        heading: content.costGuidance.heading,
        paragraphs: content.costGuidance.paragraphs,
        links: [
          { label: 'Boise home building cost guide', href: '/guides/boise-home-building-cost-guide' },
          // The planning range explorer this linked to was retired on 21 November 2026:
          // a service the estimator prices opens it on its project, any other keeps the
          // quote request (never send a visitor to an estimator that cannot price it).
          {
            label: isAddition ? 'Start your home addition estimate' : primaryAction.instant ? 'Get your build cost range' : primaryAction.label,
            href: primaryAction.href,
          },
        ],
      }
    : undefined;

  const sectionFigureByService: Record<string, { src: string; caption: string }> = {
    'custom-home-builder': {
      src: '/images/projects/eagle-mountain-modern/eagle-custom-home-kitchen.webp',
      caption: 'Rift-cut white oak cabinets and a honed black quartzite island.',
    },
    'semi-custom-homes': {
      src: '/images/projects/eagle-mountain-modern/eagle-custom-home-great-room.webp',
      caption: 'Great room with white oak floors, plaster walls, and a ledgestone fireplace.',
    },
    'build-on-your-lot': {
      src: '/images/projects/eagle-mountain-modern/eagle-custom-home-rear-patio.webp',
      caption: 'Covered rear patio with a foothills view.',
    },
    'design-build': {
      src: CONSTRUCTION_IMAGES.plans,
      caption: 'Plans and selections coordinated before construction.',
    },
    'home-plans-design': {
      src: CONSTRUCTION_IMAGES.plans,
      caption: 'Drawings and finish samples reviewed together.',
    },
    'home-additions': {
      src: CONSTRUCTION_IMAGES.framing,
      caption: 'Framing that ties new space into an existing home.',
    },
    adu: {
      src: '/images/projects/treasure-valley-adu-finished.webp',
      caption: 'Finished modern ADU with standing-seam metal roof beside a Treasure Valley home.',
    },
    'lot-evaluation': {
      src: CONSTRUCTION_IMAGES.foothills,
      caption: 'Foothills building pad review before design.',
    },
    'shop-homes-barndominiums': {
      src: CONSTRUCTION_IMAGES.shopHome,
      caption: 'Shop home with living wing on a rural Treasure Valley lot.',
    },
    'energy-efficient-homes': {
      src: CONSTRUCTION_IMAGES.insulation,
      caption: 'Insulation and air sealing before drywall.',
    },
  };
  const longFormFigure = sectionFigureByService[service.slug];
  // Only the city pages that are indexable (the sitemap rule) are linked from
  // this indexable parent.
  const indexableCities = SERVICE_AREA_CITIES.filter((c) => !isCityServiceNoindex(service.slug, c.slug));

  const scopeSplit = getScopeSplitSection(service.slug);
  const serviceSections: LandingSection[] = isAddition ? [
    {
      heading: 'Structural home additions in Ada County and Canyon County',
      paragraphs: [
        `We plan structural home additions in ${SERVICE_AREA_LINE}. Local permit paths and the details of an existing home vary, so every project begins with the home itself.`,
        'Choose a city below for local home addition guidance, or schedule an in-home planning conversation to talk through the space you need.',
      ],
      links: indexableCities.map((c) => ({
        label: `Structural home additions in ${c.name}`,
        href: `/services/${service.slug}/${c.slug}`,
      })),
      figure: longFormFigure,
    },
    {
      heading: 'A practical place to start',
      paragraphs: [
        'Useful additions start with a plain question: what would make this home work better? A bedroom, more living space, or a room that gives the household breathing room can all begin with that answer.',
        'We then look at how the new space can meet the home already there, including structure, access, utilities, exterior continuity, and the permit path.',
      ],
      figure: {
        src: CONSTRUCTION_IMAGES.interior,
        caption: 'Finished living space planned as a connected addition.',
      },
    },
  ] : [
    {
      heading: `${cityPageName} in Ada County and Canyon County`,
      paragraphs: [
        `We provide ${serviceLC} services in ${SERVICE_AREA_LINE}, with local pages for the cities listed below. Lot availability, permit paths, impact fees, and HOA design review differ between Ada County and Canyon County, so each city page covers the details that matter where you plan to build.`,
        `Choose a city below to see local ${serviceLC} guidance, or schedule a free planning consultation to discuss your build directly.`,
        ...(service.slug === 'custom-home-builder'
          ? [
              'Middleton (Canyon County) has its own city vs county permit path - see the area page.',
              'Caldwell has serviced city lots and Canyon County acreage. See the Caldwell area page for local lot and permit notes.',
            ]
          : []),
        ...(service.slug === 'build-on-your-lot'
          ? [
              'If you already own land in Caldwell, the Caldwell area page covers city and county lot checks before design starts.',
            ]
          : []),
      ],
      paragraphLinks:
        service.slug === 'custom-home-builder'
          ? [
              undefined,
              undefined,
              [{ phrase: 'area page', href: '/areas/middleton' }],
              [{ phrase: 'Caldwell area page', href: '/areas/caldwell' }],
            ]
          : service.slug === 'build-on-your-lot'
            ? [
                undefined,
                undefined,
                [{ phrase: 'Caldwell area page', href: '/areas/caldwell' }],
              ]
            : undefined,
      links: indexableCities.map((c) => ({
        label: `${cityPageName} in ${c.name}`,
        href: `/services/${service.slug}/${c.slug}`,
      })),
      figure: longFormFigure,
    },
    {
      heading: `Why design-build for your ${serviceLC}`,
      paragraphs: [
        `As a design-build home builder, we bring architectural design, engineering, estimating, permitting, and construction with one accountable company and one point of contact for your project. That removes the handoffs and finger-pointing that happen when the architect, the plan reviewer, and the general contractor all answer to someone different - and it keeps your ${serviceLC} on a single, coordinated schedule.`,
        // The line-item budget, allowances, weekly updates, and warranty are
        // already stated as scannable bullets above (benefits/inclusions) -
        // restating them here in prose was pure repetition. This paragraph
        // now adds only what those lists don't: the fixed-price framing and
        // the draw schedule.
        `You get a line-item budget with written allowances before we break ground and a published draw schedule through the build.`,
        ...(reading ? [reading.before + reading.label + reading.after] : []),
      ],
      paragraphLinks: reading ? [undefined, undefined, [{ phrase: reading.label, href: reading.href, prose: true }]] : undefined,
      figure: featuredProject?.images[1]
        ? {
            src: featuredProject.images[1].src,
            caption: `${featuredProject.images[1].label} from the ${featuredProject.title}.`,
          }
        : {
            src: images.breather,
            caption: 'Interior finishes planned for Treasure Valley home building.',
          },
    },
  ];

  // ADUs and additions open with the split between this site and Boise
  // Remodeling Co, so the scope is clear before the long-form copy.
  if (service.slug === "custom-home-builder") {
    serviceSections.unshift({
      heading: "What should I check before buying a lot?",
      paragraphs: [
        "Ask the utility providers where water, sewer and power actually connect. A line in the road can still leave a long trench to the house. On a sloped lot, compare driveway access, grading and drainage before settling on a floor plan.",
        "For example, moving a garage closer to the road may shorten the driveway while adding retaining work. Mark both locations on the same survey and ask for separate site work allowances so you can compare them.",
      ],
      links: [
        { label: "Bring the lot evaluation checklist", href: "/blog/lot-evaluation-checklist" },
        { label: "Check the permit process", href: "/blog/boise-building-permit-guide" },
        { label: "Compare home building costs", href: "/guides/boise-home-building-cost-guide" },
      ],
    });
  }
  const sections: LandingSection[] = scopeSplit ? [scopeSplit, ...serviceSections] : serviceSections;

  const schemas = [
    landingBreadcrumbs([
      { name: 'Home', url: '/' },
      { name: 'Services', url: '/services' },
      { name: service.name, url: path },
    ]),
    landingServiceSchema(service.name, content.overview),
    landingFAQSchema(faqs),
    generateSpeakableSchema({ path, name: content.headline }),
  ];

  return (
    <InteriorPage kind="services"><>
      <JsonLd data={schemas} />
      <LandingPageTemplate
        h1={content.headline}
        speakableSummary={content.overview}
        overview={content.overview}
        heroLine={content.heroLine}
        heroImageUrl={SERVICE_SCENES[service.slug]?.src ?? images.hero}
        heroImageAlt={SERVICE_SCENES[service.slug]?.alt}
        breatherImageUrl={images.breather}
        processImageUrl={images.process}
        manifestPath={path}
        planningFrom={service.planningFrom}
        primaryAction={primaryAction}
        quoteHref={quoteHref}
        costGuidance={costGuidance}
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Services', href: '/services' },
          { name: serviceLabel(service) },
        ]}
        benefits={content.benefits}
        inclusions={content.inclusions}
        timeline={content.timeline}
        processSteps={content.processSteps}
        sections={sections}
        featuredProject={featuredProject}
        showEstimatePrompt
        faqs={faqs}
        related={{ variant: 'service', serviceSlug: service.slug }}
      />
      <ProjectNextStep topic={service.slug} />
    </></InteriorPage>
  );
}
