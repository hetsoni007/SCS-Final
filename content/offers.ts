export type Offer = {
  slug: string;
  title: string;
  audience: string;
  problem: string;
  scope: string;
  stack: string;
  project: string;
  question: string;
  answer: string;
  plan: "wordpress" | "web" | "feature" | "lean" | "ai" | "custom";
};
export const offers: Offer[] = [
  {
    slug: "custom-software-development",
    title: "Custom software development",
    audience: "Operations directors",
    problem:
      "When approvals move between spreadsheets and email, it is difficult to tell which decision is current.",
    scope:
      "Map decision rights, model exceptions and deliver a permissioned workspace with an audit trail.",
    stack: "React, Node.js, PostgreSQL",
    project: "decision-rules-platform",
    question: "Can we keep our current systems?",
    answer:
      "Start with a read-only integration and agree which system owns each record before enabling writes.",
    plan: "custom",
  },
  {
    slug: "web-application-development",
    title: "Web application development",
    audience: "Teams replacing manual client onboarding",
    problem:
      "Missing documents and scattered requests slow down each new account.",
    scope:
      "Design a client portal with secure sign-in, document states and a review queue.",
    stack: "React, Node.js, MongoDB",
    project: "healthcare-staffing",
    question: "How do we limit the first release?",
    answer:
      "Choose one user role and one complete submission journey before adding reporting or payment features.",
    plan: "web",
  },
  {
    slug: "website-development-india",
    title: "Website development in India",
    audience: "Indian small businesses",
    problem:
      "Prospects on mobile need to understand your services and reach you without searching for a number.",
    scope:
      "Plan service pages, build a responsive WordPress site and check phone, WhatsApp and enquiry paths.",
    stack: "WordPress, HTML, CSS",
    project: "spec-driven-architecture",
    question: "Who updates the site?",
    answer:
      "We can set up editor permissions and a publishing walkthrough. Ongoing content work is scoped separately.",
    plan: "wordpress",
  },
  {
    slug: "mobile-app-development-india",
    title: "Mobile app development in India",
    audience: "Indian founders launching on Android and iOS",
    problem:
      "A slow connection or interrupted payment can leave a customer unsure whether an order succeeded.",
    scope:
      "Prototype the main transaction, test recovery on physical devices and prepare store submissions.",
    stack: "React Native, Expo, Node.js",
    project: "ride-hailing",
    question: "Can Android launch first?",
    answer:
      "Yes. Prioritise Android testing and keep the shared product flow ready for iOS review.",
    plan: "lean",
  },
  {
    slug: "saas-development",
    title: "SaaS product development",
    audience: "B2B subscription founders",
    problem:
      "A successful pilot can become difficult to support when every customer needs different access.",
    scope:
      "Define tenant boundaries, test permissions and instrument the first onboarding journey before adding billing.",
    stack: "Next.js, PostgreSQL, Node.js",
    project: "retail-ops",
    question: "When should we introduce subscriptions?",
    answer:
      "Test account creation and the first useful action with pilot users before automating plans and renewals.",
    plan: "web",
  },
  {
    slug: "ai-automation-services",
    title: "AI workflow automation",
    audience: "Service teams processing repetitive requests",
    problem:
      "Manual sorting leaves urgent requests waiting behind routine administration.",
    scope:
      "Evaluate a sample of redacted requests, define routing rules and build a review queue for uncertain classifications.",
    stack: "Node.js, Claude or GPT, REST APIs",
    project: "decision-rules-platform",
    question: "How will we measure usefulness?",
    answer:
      "Compare review time and correction rates on the same held-out sample before expanding the pilot.",
    plan: "ai",
  },
  {
    slug: "ai-agent-development",
    title: "AI agent development",
    audience: "Product teams connecting assistants to business tools",
    problem:
      "A chat interface alone cannot safely change a booking or update an account.",
    scope:
      "Limit tool permissions, add human confirmation for changes and test fallback behaviour on ambiguous requests.",
    stack: "TypeScript, GPT or Claude, Node.js",
    project: "spec-driven-architecture",
    question: "Can we start with read-only access?",
    answer:
      "Begin with search and draft replies. Add write operations individually after reviewing test transcripts.",
    plan: "ai",
  },
  {
    slug: "mern-stack-development",
    title: "MERN stack development",
    audience: "Teams extending JavaScript products",
    problem:
      "A change in the database can break the API and the interface at the same time.",
    scope:
      "Trace one customer action from React through Express to MongoDB and protect the contract with integration tests.",
    stack: "MongoDB, Express, React, Node.js",
    project: "store-ops",
    question: "Do we need a rewrite?",
    answer:
      "We can introduce validated API boundaries one route at a time while existing clients stay online.",
    plan: "web",
  },
  {
    slug: "react-development",
    title: "React interface development",
    audience: "Product managers with complex dashboards",
    problem:
      "Long forms and slow tables make routine work harder for operators.",
    scope:
      "Profile a frequent task, simplify state transitions and build reusable, keyboard-accessible controls.",
    stack: "React, TypeScript, CSS",
    project: "decision-rules-platform",
    question: "Can you use our component library?",
    answer:
      "We review existing patterns and extend them with documented loading, empty and error states.",
    plan: "custom",
  },
  {
    slug: "nextjs-development",
    title: "Next.js development",
    audience: "Companies combining public content and private applications",
    problem:
      "Search engines need complete public pages while signed-in customers need current, private information.",
    scope:
      "Separate static and authenticated routes, define cache boundaries and test metadata and navigation.",
    stack: "Next.js, React, TypeScript",
    project: "spec-driven-architecture",
    question: "Can we retain existing URLs?",
    answer:
      "We inventory current pages and test redirects, canonical links and sitemap coverage before switching traffic.",
    plan: "web",
  },
  {
    slug: "nodejs-development",
    title: "Node.js backend development",
    audience: "Teams running asynchronous services",
    problem:
      "A failed job can trigger repeated notifications or leave transactions unfinished.",
    scope:
      "Map job ownership, add bounded retries and instrument failures so operators can recover individual jobs.",
    stack: "Node.js, TypeScript, AWS",
    project: "hr-payroll",
    question: "How do we handle duplicate events?",
    answer:
      "Use stable operation identifiers and test replay behaviour before enabling automatic retries.",
    plan: "custom",
  },
  {
    slug: "api-development",
    title: "API development and integration",
    audience: "Businesses connecting partner platforms",
    problem:
      "Inconsistent payloads and silent integration failures make reconciliation expensive.",
    scope:
      "Specify request schemas, version endpoints and supply examples for success, validation and retry cases.",
    stack: "REST, Express, OpenAPI",
    project: "healthcare-staffing",
    question: "Can partners test before launch?",
    answer:
      "Agree sample data and a sandbox contract with each partner before processing real records.",
    plan: "custom",
  },
  {
    slug: "software-project-rescue",
    title: "Software project rescue",
    audience: "Owners inheriting an unfinished product",
    problem:
      "A stalled release makes it hard to judge whether the remaining code can be reused.",
    scope:
      "Reproduce the build, inspect critical journeys and prioritise repairs against a documented rewrite option.",
    stack: "React Native, Node.js, CI/CD",
    project: "retail-ops",
    question: "What access is needed first?",
    answer:
      "Start with read-only repository access, a test environment and a walkthrough of the failed release.",
    plan: "custom",
  },
  {
    slug: "mobile-app-maintenance",
    title: "Mobile app maintenance",
    audience: "Owners of released apps",
    problem:
      "Store policy changes and dependency upgrades can interrupt an otherwise stable product.",
    scope:
      "Review crash reports, test an upgrade branch and prepare a staged release with rollback instructions.",
    stack: "React Native, Expo, Android and iOS",
    project: "creator-marketplace",
    question: "Is ongoing support included?",
    answer:
      "Maintenance frequency, response windows and release capacity are agreed separately after a code review.",
    plan: "custom",
  },
  {
    slug: "white-label-development",
    title: "White-label software development",
    audience: "Agencies needing engineering capacity",
    problem:
      "An agency can lose control of client communication when delivery responsibilities are unclear.",
    scope:
      "Agree a communication plan, review milestones and hand over source code and implementation notes under agreed branding.",
    stack: "React, React Native, Node.js",
    project: "retail-ops",
    question: "Who speaks to the end client?",
    answer:
      "Define contact permissions, confidentiality and attribution in writing before sharing any project files.",
    plan: "custom",
  },
  {
    slug: "ui-ux-design",
    title: "UI and UX design",
    audience: "Founders testing a product before development",
    problem:
      "A polished screen can still hide a confusing sign-up or checkout journey.",
    scope:
      "Map user tasks, prototype alternative flows and document responsive states for engineering handover.",
    stack: "Wireframes, interactive prototypes, component specifications",
    project: "fan-investing",
    question: "Does a prototype include production code?",
    answer:
      "A design engagement covers flows and interaction specifications. Engineering is a separate estimate.",
    plan: "custom",
  },
];
export const campaigns: Offer[] = [
  ...offers.filter((o) =>
    [
      "website-development-india",
      "mobile-app-development-india",
      "ai-automation-services",
    ].includes(o.slug),
  ),
  {
    ...offers[3],
    slug: "mvp",
    title: "Plan a lean mobile MVP",
    audience: "First-time founders",
    problem: "Test demand before committing to a complete platform.",
    scope:
      "Pick one customer journey, agree acceptance criteria and test a working release with a pilot group.",
  },
  {
    ...offers[2],
    slug: "wordpress-india",
    title: "WordPress websites for Indian businesses",
    problem: "Publishing a new service should not require a developer.",
    scope:
      "Set up editable page templates, contact forms and a mobile navigation structure.",
  },
  {
    ...offers[3],
    slug: "react-native",
    title: "React Native development for international teams",
    audience: "Distributed product teams",
    problem:
      "Separate iOS and Android backlogs can leave customers with different features.",
    scope:
      "Build a shared flow, isolate platform-specific behaviour and review progress in agreed time zones.",
    project: "hr-payroll",
  },
];
