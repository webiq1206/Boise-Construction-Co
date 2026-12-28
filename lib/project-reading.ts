/** One editorial suggestion for a specific article or local planning question.
 * Keys and destinations are public site paths. Unlisted pages render no extra text. */
type Reading = { before: string; label: string; href: string; after: string };

export const projectReading: Readonly<Partial<Record<string, Reading>>> = {
  "/guides/meridian-home-building-guide": {
    before: "Comparing builders in Meridian? Ask who will price the first drawing and who updates the budget when the plan changes. See how ",
    label: "design-build construction", href: "/services/design-build",
    after: " connects those decisions.",
  },
  "/guides/boise-home-building-guide": {
    before: "If you want a second home on a property you already own, compare a full build with a ",
    label: "detached backyard cottage", href: "/services/adu",
    after: ". Start with access and utility locations.",
  },
  "/guides/custom-home-design-guide": {
    before: "Before committing to a floor plan, use a ",
    label: "lot evaluation", href: "/services/lot-evaluation",
    after: " to check where the driveway, foundation and utility runs could fit.",
  },
  "/blog/luxury-home-building-cost-boise": {
    before: "Before comparing ",
    label: "custom home costs per square foot", href: "/blog/custom-home-cost-per-square-foot-boise",
    after: ", check which areas each builder counted. A garage or covered patio can change the result even when the floor plans match.",
  },
  "/blog/custom-home-cost-per-square-foot-boise": {
    before: "Separate the house from the site work. A ",
    label: "lot evaluation", href: "/services/lot-evaluation",
    after: " can help you identify excavation, driveway and utility costs that a square-foot figure may leave out.",
  },
  "/blog/first-meeting-with-a-home-builder": {
    before: "Bring a list of rooms that need to connect and a sketch of the property. That gives the ",
    label: "home design team", href: "/services/home-plans-design",
    after: " a starting point even if you don’t have drawings yet.",
  },
  "/blog/multigenerational-home-design": {
    before: "If privacy matters more than a shared hallway, compare the floor plan with a ",
    label: "detached ADU", href: "/services/adu",
    after: ". Look at the walk between entrances and how each household would use the yard.",
  },
  "/blog/aging-in-place-home-design": {
    before: "If the existing footprint can’t fit a main-floor bedroom and bath, compare rearranging rooms with a ",
    label: "structural home addition", href: "/services/home-additions",
    after: ". Sketch the route from parking to the new entrance.",
  },
  "/blog/build-vs-buy-boise": {
    before: "Already own land? Compare the purchase price of a finished home with the full cost to ",
    label: "build on your lot", href: "/services/build-on-your-lot",
    after: ", including utility connections, access and site preparation.",
  },
  "/blog/adu-cost-boise": {
    before: "Mark the route from the street to the proposed cottage. A ",
    label: "site feasibility review", href: "/services/lot-evaluation",
    after: " can help you budget for equipment access and the length of utility runs.",
  },
  "/blog/how-to-compare-builder-bids": {
    before: "For a ",
    label: "design-build project", href: "/services/design-build",
    after: ", check whether each proposal covers plans, engineering and revisions. Separate those costs from construction before comparing totals.",
  },
  "/services/lot-evaluation": {
    before: "Considering a ",
    label: "detached ADU in Boise", href: "/services/adu/boise",
    after: "? Mark the existing house, access and utility routes on the lot plan before choosing a cottage layout.",
  },
  "/services/custom-home-builder": {
    before: "For a ",
    label: "design-build project in Boise", href: "/services/design-build/boise",
    after: ", ask who checks the budget when the drawings change and which selections affect the next estimate.",
  },
  "/services/home-plans-design": {
    before: "If you’re weighing a new house against a ",
    label: "structural addition in Boise", href: "/services/home-additions/boise",
    after: ", sketch the same room list on both plans. Mark which walls and stairs would change in your current home.",
  },
  "/services/build-on-your-lot": {
    before: "Have a lot in town? Use the ",
    label: "Boise home building guide", href: "/guides/boise-home-building-guide",
    after: " to compare an infill parcel with a foothills site before budgeting for access and grading.",
  },
  "/services/semi-custom-homes": {
    before: "Before ",
    label: "choosing finishes", href: "/blog/choosing-finishes-for-a-new-home",
    after: ", mark which flooring, cabinet and counter options are included in the base plan. Price upgrades separately.",
  },
  "/services/energy-efficient-homes": {
    before: "When planning a ",
    label: "covered patio", href: "/blog/covered-outdoor-living-new-home",
    after: ", compare how far the roof will shade the windows in summer and how much winter light will reach the room.",
  },
  "/blog/what-drives-home-building-costs-boise": {
    before: "Compare ",
    label: "one story with two", href: "/blog/single-story-vs-two-story-home",
    after: " using the same finished floor area. Ask how the roof, foundation and stair space affect each estimate.",
  },
  "/services/shop-homes-barndominiums": {
    before: "Trace the route from the shop to the kitchen on your sketch. These ",
    label: "floor plan ideas", href: "/blog/custom-home-floor-plan-ideas-boise",
    after: " can help you place a mudroom where work boots and tools can stay.",
  },
  "/areas/meridian": {
    before: "To ",
    label: "compare builder bids", href: "/blog/how-to-compare-builder-bids",
    after: ", mark the driveway, utility runs and finish allowances on the same plan. Ask which items are included in the base price.",
  },
  "/areas/boise": {
    before: "Before comparing ",
    label: "custom home costs per square foot", href: "/blog/custom-home-cost-per-square-foot-boise",
    after: ", ask each builder to separate finished living space, the garage and site work.",
  },
  "/areas/caldwell": {
    before: "If you’re weighing ",
    label: "building versus buying", href: "/blog/build-vs-buy-boise",
    after: ", price the lot, site preparation and utility connections alongside the house. Compare that total with a finished home.",
  },
  "/areas/nampa": {
    before: "Walk the parcel with a ",
    label: "lot evaluation checklist", href: "/blog/lot-evaluation-checklist",
    after: " and mark the driveway, access for equipment and utility locations before choosing a floor plan.",
  },
  "/areas/middleton": {
    before: "For acreage without municipal service, review ",
    label: "well and septic costs", href: "/blog/well-and-septic-cost-idaho",
    after: " separately from the house. Verify which utilities reach the property before comparing lots.",
  },
  "/areas/garden-city": {
    before: "On a tight parcel, start with a ",
    label: "lot evaluation checklist", href: "/blog/lot-evaluation-checklist",
    after: ". Check the space left for the house after accounting for access, parking and utility routes.",
  },
  "/areas/eagle": {
    before: "When comparing ",
    label: "custom home finish budgets", href: "/blog/luxury-home-building-cost-boise",
    after: ", ask for separate allowances for windows, millwork and fixtures. Differences in those selections can be hard to see in a total price.",
  },
  "/areas/kuna": {
    before: "Before relying on a base price, check ",
    label: "fees and utility connections", href: "/blog/impact-fees-and-utility-connections",
    after: " for the parcel and ask which costs are already in the builder’s proposal.",
  },
  "/areas/star": {
    before: "Compare ",
    label: "production and custom home plans", href: "/blog/production-vs-custom-home-builder",
    after: " with the same room list. Identify the changes you need before choosing between an existing design and a new one.",
  },
};
