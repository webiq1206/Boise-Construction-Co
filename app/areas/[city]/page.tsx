import { projectReading } from "@/lib/project-reading";
import ProjectNextStep from "@/components/ProjectNextStep";
import { InteriorPage } from '@/components/approved/InteriorLayout';
import { JsonLd } from '@/components/seo/JsonLd';
import type { LandingProof,LandingSection } from '@/components/seo/LandingPageTemplate';
import { LandingPageTemplate } from '@/components/seo/LandingPageTemplate';
import { withBrandPageMetadata } from '@/lib/brand-page-metadata';
import {
landingBreadcrumbs,
landingFAQSchema,
} from '@/lib/landing-schema';
import { buildPageMetadata,isCityServiceNoindex } from '@/lib/page-metadata';
import { permitGuidance, permitSource } from '@/lib/permitGuidance';
import { generateSpeakableSchema } from '@/lib/schema';
import { CITY_SEO_DATA, indianCreekDescription, serviceCityHeadingName } from '@/lib/seo';
import { areaPath,CITY_SLUGS,cityServicePath,getCityBySlug,servicePath } from '@/lib/seo-routes';
import { getAreaImageSet } from '@/shared/cityServiceImages';
import { contentImageAlt } from '@/shared/imageAlts';
import { getCountyLabel,SERVICES } from '@/shared/contentData';
import { getGalleryProjectsForCity } from '@/shared/galleryData';
import { getAreaCityCopy } from '@/shared/content/areaCopy';
import { BOISE_LOT_PLANNING } from '@/shared/content/boisePlanning';
import { LOCATION_GUIDES } from '@/shared/content/locationGuides';
import { guidePath } from '@/shared/contentHubs';
import { AREA_PAGE_FAQS,getAreaIntro } from '@/shared/seoContent';
import { SITE_CONFIG } from '@/shared/siteConfig';
import { CONSTRUCTION_IMAGES } from '@/shared/siteImages';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return CITY_SLUGS.map((city) => ({ city }));
}

export async function generateMetadata(
  props: {
    params: Promise<{ city: string }>;
  }
) {
  const params = await props.params;
  const cityData = getCityBySlug(params.city);
  if (!cityData) return {};
  return withBrandPageMetadata(await (buildPageMetadata({
    kind: 'area',
    cityName: cityData.name,
    citySlug: cityData.slug,
    path: areaPath(cityData.slug),
  })), "/areas/[city]");
}

const planningQuestions: Record<string, { question: string; answer: string }> = {
  "boise": {"question": "How can I compare two Boise lots for the same floor plan?", "answer": "Mark the building footprint and driveway on each survey. Compare the usable yard, slope, utility routes and site work for each lot before comparing the combined land and build budgets."},
  "meridian": {"question": "What should I check before choosing a plan for a Meridian subdivision?", "answer": "Get the recorded plat and any design guidelines. Check garage placement, lot coverage and exterior materials against the plan before paying for drawings that may need revisions."},
  "eagle": {"question": "How does a sloped Eagle lot affect the build budget?", "answer": "Ask for a site sketch that shows the driveway, entry and finished floor elevations. Compare grading, retaining and drainage costs with a plan that follows the slope."},
  "nampa": {"question": "What belongs in a build-on-your-lot comparison in Nampa?", "answer": "Ask each builder to identify utility connections, excavation, driveway work and finish allowances separately. A lower base price can leave more of those costs outside the contract."},
  "kuna": {"question": "Can I plan a shop and home together on a Kuna parcel?", "answer": "Start with a site plan showing both footprints, vehicle access and utility routes. Confirm allowed uses for the parcel before deciding whether to build together or in phases."},
  "star": {"question": "How do I allow for a future addition when building in Star?", "answer": "Sketch the future rooms alongside the initial plan. Check how an expansion would affect windows, rooflines, access and usable yard space before finalizing the footprint."},
  "middleton": {"question": "What should I ask about utilities on land near Middleton?", "answer": "Request written confirmation of available services, connection locations and costs for the specific parcel. Separate work at the road from the cost of reaching the house."},
  "caldwell": {"question": "What should I bring to a Caldwell lot review?", "answer": "Bring the parcel number, a survey if available, any recorded easements and a rough floor plan. Flag driveway access and the distance from services to the proposed home."},
  "garden-city": {"question": "How do I evaluate a narrow Garden City infill lot?", "answer": "Draw the buildable width after setbacks and easements. Allow for parking, construction access and outdoor space before comparing a single-level plan with a two-story layout."},
};

export default async function AreaPage(props: { params: Promise<{ city: string }> }) {
  const params = await props.params;
  const city = getCityBySlug(params.city);
  if (!city) notFound();

  const seo = CITY_SEO_DATA[city.name];
  const county = getCountyLabel(city.county);
  const path = areaPath(city.slug);
  const reading = projectReading[path];
  const cityCopy = getAreaCityCopy(city.slug);
  const overview = getAreaIntro(city);
  const answerFirst = `${city.name}, Idaho is in ${county}. ${SITE_CONFIG.name} builds there as a design-build home builder. Ada County and Canyon County permit steps are on the permit-flow page.`;
  const middletonLead = city.slug === 'middleton' ? cityCopy?.lead : undefined;
  const images = getAreaImageSet(city.slug);
  const localNote = seo
    ? `We serve ${city.name} homeowners${seo.neighborhoods.length ? ` across ${seo.neighborhoods.slice(0, 3).join(', ')}` : ''}, and all of ${county}. Addresses outside city limits go through the county instead; we check this for you at the first visit.`
    : `We serve ${city.name} and all of ${county} with design-build home construction. Addresses outside city limits go through the county instead; we check this for you at the first visit.`;

  // The location guide for this city (informational: "building a new home in
  // {city}"); this page owns the commercial "home builder {city}" term.
  const guide = LOCATION_GUIDES.find((g) => g.guideType === 'location' && g.linkedCities?.[0] === city.slug);
  const neighborhoods = seo?.neighborhoods ?? [];
  const landmarks = seo?.landmarks ?? [];
  const creek = indianCreekDescription(city.name);

  const sections: LandingSection[] = [
    ...(city.slug === 'boise' ? [BOISE_LOT_PLANNING] : []),
    ...(city.slug === 'middleton'
      ? [
          {
            heading: 'Custom home builder serving Middleton',
            paragraphs: [
              'Home builders in Middleton work with both city lots and Canyon County acreage. As your custom home builder in Middleton, we handle lot evaluation, design, engineering, permitting, and construction as one accountable company with one point of contact, so drawings, budget, and schedule stay tied together.',
              'For local permit and land detail, read our Middleton home building guide. For Treasure Valley process and planning ranges, see custom home builder.',
            ],
            paragraphLinks: [
              undefined,
              [
                {
                  phrase: 'Middleton home building guide',
                  href: '/guides/middleton-home-building-guide',
                },
                { phrase: 'custom home builder', href: '/services/custom-home-builder' },
              ],
            ],
            bullets: [
              'Fully custom homes designed around your lot and how you live',
              'Semi-custom plans adapted for timeline and budget range',
              'Build on your lot when you already own the land',
            ],
            bulletsAfterParagraph: 0,
          } satisfies LandingSection,
        ]
      : []),
    {
      heading: `Home building services in ${city.name}`,
      paragraphs: [
        `${SITE_CONFIG.name} is a design-build home builder serving ${city.name} and the surrounding ${county} area. Whether you are building a fully custom home, adapting a semi-custom plan, or building on land you already own, every project runs through one accountable team - from the first planning consultation and lot review, through design, permits, construction, and the day you get the keys.`,
        reading
          ? reading.before + reading.label + reading.after
          : `Explore the services we offer in ${city.name} below, each with its typical scope and budget guidance.`,
      ],
      paragraphLinks: reading ? [undefined, [{ phrase: reading.label, href: reading.href, prose: true }]] : undefined,
      // A city page only where that combination is indexable (the sitemap
      // rule); otherwise the service overview, so no indexable page spends a
      // link on a noindexed combination.
      // Descriptive service anchors. ADUs and additions use the names that
      // state this site's side of the split (detached ADUs, structural
      // additions); conversions and interior work belong to Boise Remodeling Co.
      links: SERVICES.map((s) => {
        const name = serviceCityHeadingName(s);
        return isCityServiceNoindex(s.slug, city.slug)
          ? { label: `${name} across the Treasure Valley`, href: servicePath(s.slug) }
          : { label: `${name} in ${city.name}`, href: cityServicePath(s.slug, city.slug) };
      }),
      figure: {
        src:
          city.slug === 'eagle'
            ? '/images/projects/eagle-mountain-modern/eagle-custom-home-front-exterior.webp'
            : images.breather,
        caption: contentImageAlt(city.slug === 'eagle'
          ? '/images/projects/eagle-mountain-modern/eagle-custom-home-front-exterior.webp'
          : images.breather),
      },
    },
    {
      heading: `Neighborhoods and lots we build on in ${city.name}`,
      paragraphs: [
        neighborhoods.length
          ? `We build throughout ${city.name}, including ${neighborhoods.join(', ')}.${creek ? ` ${creek}` : ''} Lots vary block by block in setbacks, utilities, soil, and slope, so we evaluate the specific parcel before we price the home rather than applying a flat square-foot number.`
          : creek
            ? `We build throughout ${city.name}. ${creek} We evaluate each parcel for setbacks, utilities, soil, and slope before we price the home rather than applying a flat square-foot number.`
            : `We build throughout ${city.name}, evaluating each parcel for setbacks, utilities, soil, and slope before we price the home rather than applying a flat square-foot number.`,
        landmarks.length
          ? `As a local team familiar with ${city.name} landmarks like ${landmarks.slice(0, 3).join(', ')}, we understand the area's character and how to design a home that fits its street and holds its value.`
          : `As a local team, we understand the area's character and how to design a home that fits its street and holds its value.`,
        ...(guide && city.slug !== 'middleton'
          ? [`Lots, permits and budgets are covered in more depth in our guide to building a new home in ${city.name}.`]
          : []),
      ],
      paragraphLinks:
        guide && city.slug !== 'middleton'
          ? [undefined, undefined, [{ phrase: `building a new home in ${city.name}`, href: guidePath(guide.slug) }]]
          : undefined,
      figure: {
        src:
          city.slug === 'eagle'
            ? '/images/projects/eagle-mountain-modern/eagle-custom-home-great-room.webp'
            : CONSTRUCTION_IMAGES.lot,
        caption:
          city.slug === 'eagle'
            ? 'Great room with black steel window wall, white oak floor, and ledgestone fireplace.'
            : `Lot and living-space planning for ${city.name}.`,
      },
    },
    {
      heading: `Permits and planning in ${city.name}`,
      links: [
        ...(permitSource(city.name)
          ? [{ label: `Official ${city.name} permit guidance`, href: permitSource(city.name)! }]
          : []),
        { label: 'Ada and Canyon County permit flow', href: '/resources/ada-canyon-permit-flow' },
        { label: 'Custom home builder', href: '/services/custom-home-builder' },
      ],
      paragraphs: [
        permitGuidance(city.name),
        'Addresses outside city limits go through the county instead; we check this for you at the first visit.',
        'We confirm the required submissions and inspection steps for your scope, then account for them in the project schedule.',
        seo?.climate
          ? `Our ${city.name} designs also account for the local ${seo.climate}, from insulation levels and window specification to a building envelope and exterior materials that hold up to freeze-thaw cycles.`
          : `Our designs also account for the Treasure Valley climate, from insulation levels and window specification to a building envelope built for freeze-thaw cycles.`,
      ],
    },
  ];

  // Concept-home imagery only - no seeded testimonials or star ratings until
  // genuine, verified reviews exist.
  const cityProjects = getGalleryProjectsForCity(city.slug);
  const proof: LandingProof | undefined =
    cityProjects.length > 0
      ? {
          projects: cityProjects.map((p) => ({
            title: p.title,
            description: p.description,
            exteriorImageUrl: p.images[0]?.src ?? "",
            interiorImageUrl: p.images[1]?.src ?? p.images[0]?.src ?? "",
          })),
        }
      : undefined;

  const h1 =
    city.slug === 'middleton'
      ? 'Custom home builder in Middleton, Idaho'
      : `Home builder in ${city.name}, Idaho`;
  const existingFaqs = cityCopy?.faqs ?? [
    ...AREA_PAGE_FAQS,
    {
      question: `Do you build in ${city.name}, Idaho?`,
      answer: `Yes. ${city.name} is part of our Treasure Valley service area. We build custom homes, semi-custom homes, and homes on land you already own, and we can evaluate a ${city.name} lot before you buy it.`,
    },
    {
      question: `Which county is ${city.name} in?`,
      answer: `${city.name} is in ${county}. The permit steps for Ada County and Canyon County are compared on the Ada and Canyon County permit-flow page.`,
    },
  ];

  const planning = planningQuestions[city.slug];
  const faqs = planning ? [planning, ...existingFaqs] : existingFaqs;
  const schemas = [
    landingBreadcrumbs([
      { name: 'Home', url: '/' },
      { name: 'Service Areas', url: '/areas' },
      { name: city.name, url: path },
    ]),
    landingFAQSchema(faqs),
    generateSpeakableSchema({ path, name: h1 }),
  ];

  return (
    <InteriorPage kind="areas"><>
      <JsonLd data={schemas} />
      <LandingPageTemplate
        priorityPlanning={city.slug === 'boise'}
        h1={h1}
        speakableSummary={overview}
        overview={middletonLead ? overview : `${answerFirst} ${overview}`}
        overviewParagraphs={middletonLead}
        overviewEmphasis={middletonLead ? 'custom home builder in Middleton' : undefined}
        heroImageUrl={images.hero}
        breatherImageUrl={images.breather}
        processImageUrl={images.process}
        manifestPath={path}
        breadcrumbs={[
          { name: 'Home', href: '/' },
          { name: 'Service areas', href: '/areas' },
          { name: city.name },
        ]}
        benefits={[
          `Local experience in ${city.name} and ${county}`,
          'Design-build team, one accountable contact',
          'Line-item budget before we break ground',
          'Written workmanship warranty',
        ]}
        localNote={localNote}
        sections={sections}
        proof={proof}
        showEstimatePrompt
        faqs={faqs}
        related={{ variant: 'area', citySlug: city.slug }}
      />
      <ProjectNextStep topic={city.slug} />
    </></InteriorPage>
  );
}
