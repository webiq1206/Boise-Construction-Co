import ProjectStudio from "@/components/studio/ProjectStudio";
import planningPage from "@/components/studio/construction.json";
import ProjectCover, { ProjectPlanner } from "@/components/ProjectCover";
import { ProofStrip } from "@/components/family/ProofStrip";
import {
  CONTRACTOR_LICENSE_SEARCH_URL,
  CONTRACTOR_REGISTRATION_LABEL,
} from "@/shared/contractorRegistration";

/** Construction-owned media, preserving the existing family hero content and styles. */
export function HomeHero() {
  return (
    <>
      <ProjectCover brand="construction" />
      <ProjectStudio page={planningPage} />
      <details className="p5-extra">
        <summary>Construction services, estimates and credentials</summary>
      {/* Facts this site already publishes, nothing new: the line-item budget, the
          Friday updates, one accountable team, and the DOPL-linked registration. */}
      <ProofStrip
        items={[
          { label: "Budget", text: "Line-item budget before construction" },
          { label: "Updates", text: "Written updates every Friday" },
          { label: "One team", text: "One accountable design-build team" },
          {
            label: "Registered",
            text: CONTRACTOR_REGISTRATION_LABEL,
            href: CONTRACTOR_LICENSE_SEARCH_URL,
            linkTitle: 'Idaho contractor registration details',
            linkLabel: `${CONTRACTOR_REGISTRATION_LABEL}, opens in a new tab`,
            newTab: true,
          },
        ]}
      />
      <ProjectPlanner brand="construction" />
      </details>
    </>
  );
}
