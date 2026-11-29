import { estimatorContinuation } from "@/lib/p5/legacyContinuation";
/**
 * Tool layer for the site assistant.
 *
 * The assistant prices nothing. This site's own planning range and repair
 * pricing were retired (owner, 29 November 2026: nothing may use the old
 * estimators), so no pricing engine is imported here. The three older tool
 * names stay because the model may still call them and the shared entry-point
 * test pins them: each answers with the continuation, never a price, a saved
 * estimate or a lead. A price range comes from the instant estimate at
 * /instant-estimate; a request to a person goes through /estimate, where the
 * visitor's contact details and consent are taken.
 */
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { SERVICES, SERVICE_AREA_CITIES } from "@/shared/contentData";
import { HOW_WE_BUILD_STEPS } from "@/shared/siteContent";
import { SITE_CONFIG } from "@/shared/siteConfig";

const businessInfoSchema = z.object({
  topic: z.enum(["services", "service_areas", "process", "contact", "company"]),
});

const CONTINUE =
  "Continue the customer project in /estimate. This action returns no price and sends no lead. Do not collect extra measurements before continuing.";
const NO_INPUT = { type: "object" as const, properties: {} };

export const ASSISTANT_TOOLS: Anthropic.Messages.Tool[] = [
  { name: "calculate_estimate", description: CONTINUE, input_schema: NO_INPUT },
  { name: "price_re10_repairs", description: CONTINUE, input_schema: NO_INPUT },
  {
    name: "get_business_info",
    description:
      "Look up verified facts about Boise Construction Co: services offered, service areas, the build process, and contact details. Use this instead of recalling facts from memory.",
    input_schema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: ["services", "service_areas", "process", "contact", "company"],
        },
      },
      required: ["topic"],
    },
  },
  { name: "submit_lead", description: CONTINUE, input_schema: NO_INPUT },
];

function executeGetBusinessInfo(input: unknown): string {
  const parsed = businessInfoSchema.safeParse(input);
  if (!parsed.success) return JSON.stringify({ error: "Invalid topic" });

  switch (parsed.data.topic) {
    case "services":
      return JSON.stringify({
        services: SERVICES.map((s) => ({
          name: s.name,
          description: s.shortDescription,
          page: `/services/${s.slug}`,
        })),
        note: "A preliminary price range is available from the instant estimate at /instant-estimate.",
      });
    case "service_areas":
      return JSON.stringify({
        serviceArea: SITE_CONFIG.address.serviceArea,
        cities: SERVICE_AREA_CITIES.map((c) => ({ name: c.name, county: c.county === "ada" ? "Ada County" : "Canyon County" })),
        counties: ["Ada County", "Canyon County"],
      });
    case "process":
      return JSON.stringify({
        steps: HOW_WE_BUILD_STEPS.map((s) => ({ step: s.number, title: s.title, description: s.desc })),
      });
    case "contact":
      return JSON.stringify({
        phone: SITE_CONFIG.phone,
        email: SITE_CONFIG.email,
        location: SITE_CONFIG.address.cityState,
        serviceArea: SITE_CONFIG.address.serviceArea,
        consultationPage: "/consultation",
        requestPage: "/estimate",
        instantEstimatePage: "/instant-estimate",
      });
    case "company":
      return JSON.stringify({
        name: SITE_CONFIG.name,
        legalName: SITE_CONFIG.legalName,
        location: SITE_CONFIG.address.cityState,
        serviceArea: SITE_CONFIG.address.serviceArea,
        summary:
          "Custom home builder serving the Treasure Valley. Line-item budgets before construction, written change orders only, weekly written updates, workmanship warranty.",
      });
  }
}

export async function executeAssistantTool(
  name: string,
  input: unknown,
  _origin: string,
): Promise<string> {
  switch (name) {
    case "calculate_estimate":
    case "price_re10_repairs":
    case "submit_lead":
      return JSON.stringify(estimatorContinuation());
    case "get_business_info":
      return executeGetBusinessInfo(input);
    default:
      return JSON.stringify({ error: `Unknown tool: ${name}` });
  }
}
