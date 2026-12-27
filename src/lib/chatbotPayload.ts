/**
 * Shapes the public portfolio JSON (GET /api/portfolio/:id) into the dataset
 * the Profile Assistant expects, so the widget can hand it over with
 * AppChat.setData() in manual mode (no login token).
 *
 * The chatbot keeps top-level scalar values as "shared" data for every role
 * and reduces the `profiles` list to PUBLIC_FIELDS (name, role, city, skills).
 * So the whole public portfolio goes in as readable top-level fields, and a
 * one-item `profiles` list lets the widget show a loaded count and the
 * profile fields. Only data already exposed by the public portfolio endpoint
 * is included here.
 */

type ContactItem = { title?: string; displayName?: string };

type SkillItem = { name?: string };

type ProjectFeature = { title?: string; description?: string };

type ProjectItem = {
  name?: string;
  projectHeading?: string;
  projectOrg?: string;
  projectRole?: string;
  projectDetail?: {
    description?: string;
    keyFeatures?: ProjectFeature[];
    technologiesUsed?: string[] | Record<string, string>;
    outcome?: string;
  };
};

type EducationItem = {
  title?: string;
  institution?: string;
  date?: string;
  location?: string;
  details?: string;
  percentage?: string;
};

type ExperienceItem = {
  jobRole?: string;
  org_title?: string;
  date?: string;
  location?: string;
};

type CertificationItem = {
  name?: string;
  issuer?: string;
  issueDate?: string;
  credentialUrl?: string;
};

type SocialLink = { name?: string; link?: string };

export type PortfolioData = {
  projectNavbarData?: { projectName?: string; profileImage?: string };
  contactData?: {
    fName?: string;
    lName?: string;
    role?: string;
    contact?: ContactItem[];
  };
  aboutData?: { title?: string; description?: string; "sub-description"?: string };
  resumeData?: {
    resumeLink?: string;
    projectData?: { projects?: ProjectItem[] };
    educationData?: { educationItems?: EducationItem[] };
    experienceData?: { experienceItems?: ExperienceItem[] };
    skillsData?: { skillItems?: SkillItem[] };
    certificationData?: { certificationItems?: CertificationItem[] };
  };
  socialLinks?: SocialLink[];
};

const decodeEntities = (text: string): string =>
  text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCharCode(Number(code)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCharCode(parseInt(code, 16)),
    );

/** Drop HTML markup (rich-text descriptions) and decode basic entities. */
const stripHtml = (value: unknown): string => {
  if (typeof value !== "string") return "";
  return decodeEntities(
    value
      .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  );
};

/** Single-line text: strips markup, trims and collapses whitespace. */
const clean = (value: unknown): string =>
  stripHtml(value).replace(/\s+/g, " ").trim();

/** Multi-line text: strips markup and keeps paragraph breaks. */
const block = (value: unknown): string =>
  stripHtml(value)
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

/** Keep long descriptions short enough for the chatbot's inline data limit. */
const clip = (value: string, limit: number): string =>
  value.length > limit ? `${value.slice(0, limit).trimEnd()}…` : value;

const list = <T>(value: T[] | null | undefined): T[] =>
  Array.isArray(value) ? value : [];

const formatTechnologies = (value: unknown): string => {
  if (Array.isArray(value)) {
    return value.map(clean).filter(Boolean).join(", ");
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([group, groupValue]) => {
        const label = clean(group)
          .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
          .toLowerCase();
        const text = Array.isArray(groupValue)
          ? groupValue.map(clean).filter(Boolean).join(", ")
          : clean(groupValue);
        return text ? `${label}: ${text}` : "";
      })
      .filter(Boolean)
      .join("; ");
  }
  return clean(value);
};

const formatProject = (
  project: ProjectItem | null | undefined,
  descriptionLimit: number,
): string => {
  if (!project) return "";
  const title = clean(project.projectHeading) || clean(project.name);
  if (!title) return "";

  const detail = project.projectDetail || {};
  const meta = [
    clean(project.projectRole) ? `Role: ${clean(project.projectRole)}` : "",
    clean(project.projectOrg) ? `Organisation: ${clean(project.projectOrg)}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  let line = `- ${title}${meta ? ` (${meta})` : ""}`;
  const description = clip(clean(detail.description), descriptionLimit);
  if (description) line += `: ${description}`;

  const technologies = formatTechnologies(detail.technologiesUsed);
  if (technologies) line += ` Technologies: ${technologies}.`;

  const features = list(detail.keyFeatures)
    .map((feature) => {
      const featureTitle = clip(clean(feature?.title), 120);
      const featureDescription = clip(clean(feature?.description), 200);
      if (featureTitle && featureDescription) {
        return `${featureTitle} (${featureDescription})`;
      }
      return featureTitle || featureDescription;
    })
    .filter(Boolean);
  if (features.length) line += ` Key features: ${features.join("; ")}.`;

  const outcome = clip(clean(detail.outcome), 250);
  if (outcome) line += ` Outcome: ${outcome}`;

  return line;
};

const formatExperience = (item: ExperienceItem | null | undefined): string => {
  if (!item) return "";
  const jobRole = clean(item.jobRole);
  const organisation = clean(item.org_title);
  if (!jobRole && !organisation) return "";

  const heading = [jobRole, organisation ? `at ${organisation}` : ""]
    .filter(Boolean)
    .join(" ");
  const extras = [clean(item.date), clean(item.location)].filter(Boolean);
  return `- ${heading}${extras.length ? ` (${extras.join(", ")})` : ""}`;
};

const formatEducation = (item: EducationItem | null | undefined): string => {
  if (!item) return "";
  const title = clean(item.title);
  const institution = clean(item.institution);
  if (!title && !institution) return "";

  let line = `- ${title}${institution ? `${title ? ", " : ""}${institution}` : ""}`;
  const extras = [
    clean(item.date),
    clean(item.location),
    clean(item.details),
    clean(item.percentage),
  ].filter(Boolean);
  if (extras.length) line += ` (${extras.join(", ")})`;
  return line;
};

const formatCertification = (
  item: CertificationItem | null | undefined,
): string => {
  if (!item) return "";
  const name = clean(item.name);
  if (!name) return "";

  let line = `- ${name}`;
  const issuer = clean(item.issuer);
  const issueDate = clean(item.issueDate);
  const credentialUrl = clean(item.credentialUrl);
  if (issuer) line += ` by ${issuer}`;
  if (issueDate) line += ` (${issueDate})`;
  if (/^https?:\/\//i.test(credentialUrl)) line += ` ${credentialUrl}`;
  return line;
};

export function buildChatbotPayload(
  portfolio: PortfolioData | null | undefined,
): Record<string, unknown> {
  const data = portfolio || {};
  const contact = data.contactData || {};
  const about = data.aboutData || {};
  const nav = data.projectNavbarData || {};
  const resume = data.resumeData || {};

  const contactItems = list(contact.contact);
  const name =
    [clean(contact.fName), clean(contact.lName)].filter(Boolean).join(" ") ||
    clean(nav.projectName) ||
    clean(about.title);
  const role = clean(contact.role);

  const address =
    contactItems
      .map((item) =>
        clean(item?.title).toLowerCase() === "address"
          ? clean(item?.displayName)
          : "",
      )
      .find(Boolean) || "";
  const city = address.split(",")[0]?.trim() || "";

  const skills = list(resume.skillsData?.skillItems)
    .map((item) => clean(item?.name))
    .filter(Boolean);

  const aboutText = clip(
    block(about.description) || block(about["sub-description"]),
    1500,
  );

  const experience = list(resume.experienceData?.experienceItems)
    .map(formatExperience)
    .filter(Boolean);

  // Keep the whole payload under the chatbot's inline data limit (~12k chars)
  // even for portfolios with many projects, so no section gets cut off.
  const projectItems = list(resume.projectData?.projects);
  const projectDescriptionLimit = Math.max(
    200,
    Math.min(600, Math.floor(6000 / Math.max(1, projectItems.length))),
  );
  const projects = projectItems
    .map((project) => formatProject(project, projectDescriptionLimit))
    .filter(Boolean);

  const education = list(resume.educationData?.educationItems)
    .map(formatEducation)
    .filter(Boolean);
  const certifications = list(resume.certificationData?.certificationItems)
    .map(formatCertification)
    .filter(Boolean);

  const seenContacts = new Set<string>();
  const contactLines: string[] = [];
  contactItems.forEach((item) => {
    const value = clean(item?.displayName);
    if (!value || seenContacts.has(value)) return;
    seenContacts.add(value);
    const label = clean(item?.title);
    contactLines.push(label ? `${label}: ${value}` : value);
  });

  const socials = list(data.socialLinks)
    .map((item) => {
      const socialName = clean(item?.name);
      const link = clean(item?.link);
      if (!socialName && !link) return "";
      return socialName && link
        ? `${socialName}: ${link}`
        : socialName || link;
    })
    .filter(Boolean);

  const resumeLink = clean(resume.resumeLink);

  const payload: Record<string, unknown> = {};
  if (name) payload.name = name;
  if (role) payload.role = role;
  if (city) payload.city = city;
  if (skills.length) payload.skills = skills.join(", ");
  if (aboutText) payload.about = aboutText;
  if (experience.length) payload.experience = experience.join("\n");
  if (projects.length) payload.projects = projects.join("\n");
  if (education.length) payload.education = education.join("\n");
  if (certifications.length) payload.certifications = certifications.join("\n");
  if (contactLines.length) payload.contact = contactLines.join(" | ");
  if (socials.length) payload.social_links = socials.join(" | ");
  if (/^https?:\/\//i.test(resumeLink)) payload.resume = resumeLink;

  // One-item profile list: the chatbot shows "1 profiles" and the fields it
  // knows how to display without login.
  payload.profiles = [{ name, role, city, skills }];

  return payload;
}
