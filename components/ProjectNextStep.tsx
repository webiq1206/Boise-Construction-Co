import { collection } from "./projectCollection";

const topics = ["build-on|buying|land-|lot-|site-|slope|acre|infill|well-", "design|architect|finish|drawings|contractor|process|plans?|floor|allowance|budget|contract|cost", "construction|location|where|neighborhood|comparison|treasure-valley", "(?:^|-)adu|guest-house|cottage|accessory-dwelling"].map(source => new RegExp(source, "i"));
const planning = collection.construction;

/** Only add the matching step. Keep unrelated guides and their own calls to action intact. */
export default function ProjectNextStep({topic}: {topic: string}) {
  const index = topics[3].test(topic) ? 3 : topics.findIndex(rule => rule.test(topic));
  if (index < 0) return null;
  const choice = planning.ideas[index];
  if (choice.link.split("/").pop() === topic) return null;
  return <aside className="p5-step" aria-label="Project planning">
    <div><h2>{choice.headline}</h2><p>{choice.answer}</p></div>
    <div><a href={choice.link}>{choice.action}</a><a href={choice.estimate}>{choice.cta}</a></div>
  </aside>;
}
