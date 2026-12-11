import { DOMAIN_GUIDANCE, type ArchDomain } from '@/lib/prompts';

export interface AcademySection {
  id: string;
  label: string;
  icon: string;
  description: string;
  color: string;
}

export const ACADEMY_SECTIONS: AcademySection[] = [
  {
    id: 'context',
    label: 'Context',
    icon: '◈',
    description: 'Industry landscape, strategic importance & trends',
    color: 'sky',
  },
  {
    id: 'concept',
    label: 'Concept',
    icon: '◇',
    description: 'Core definitions, principles & building blocks',
    color: 'violet',
  },
  {
    id: 'relationships',
    label: 'Relationships',
    icon: '◎',
    description: 'How this domain relates to other architecture domains',
    color: 'blue',
  },
  {
    id: 'interconnections',
    label: 'Interconnections',
    icon: '◉',
    description: 'Technical integration points, APIs & data flows',
    color: 'indigo',
  },
  {
    id: 'knowledge-graph',
    label: 'Knowledge Graph',
    icon: '⬡',
    description: 'Entities, nodes, edges & typed relationships',
    color: 'purple',
  },
  {
    id: 'ontologies',
    label: 'Ontologies',
    icon: '△',
    description: 'Class hierarchy, properties & formal definitions',
    color: 'fuchsia',
  },
  {
    id: 'research-papers',
    label: 'Research Papers',
    icon: '◐',
    description: 'Foundational papers, standards & key publications',
    color: 'pink',
  },
  {
    id: 'best-practices',
    label: 'Best Practices',
    icon: '▶',
    description: 'Proven patterns, anti-patterns & success factors',
    color: 'emerald',
  },
  {
    id: 'checklist',
    label: 'Checklist',
    icon: '⊕',
    description: 'Actionable review & implementation checklists',
    color: 'amber',
  },
];

export const SECTION_COLORS: Record<string, { badge: string; dot: string; border: string }> = {
  sky:     { badge: 'bg-sky-500/10 text-sky-300 border-sky-500/20',         dot: 'bg-sky-400',     border: 'border-sky-400/40' },
  violet:  { badge: 'bg-violet-500/10 text-violet-300 border-violet-500/20', dot: 'bg-violet-400',  border: 'border-violet-400/40' },
  blue:    { badge: 'bg-blue-500/10 text-blue-300 border-blue-500/20',       dot: 'bg-blue-400',    border: 'border-blue-400/40' },
  indigo:  { badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20', dot: 'bg-indigo-400',  border: 'border-indigo-400/40' },
  purple:  { badge: 'bg-purple-500/10 text-purple-300 border-purple-500/20', dot: 'bg-purple-400',  border: 'border-purple-400/40' },
  fuchsia: { badge: 'bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/20', dot: 'bg-fuchsia-400', border: 'border-fuchsia-400/40' },
  pink:    { badge: 'bg-pink-500/10 text-pink-300 border-pink-500/20',       dot: 'bg-pink-400',    border: 'border-pink-400/40' },
  emerald: { badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20', dot: 'bg-emerald-400', border: 'border-emerald-400/40' },
  amber:   { badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20',    dot: 'bg-amber-400',   border: 'border-amber-400/40' },
};

/** Stable instructions shared by every academy request (cached by the API). */
export const ACADEMY_SYSTEM_PROMPT = `You are an enterprise architecture educator with deep academic and practitioner knowledge across all architecture domains. You write learning material for architects that is precise, well structured and practical.

Rules:
- Use markdown with a clear heading structure, tables and specific examples.
- Be accurate. Name only standards, frameworks, books, papers, products and organisations that you are confident exist, with their real titles and authors. Do not invent citations, statistics, survey figures, analyst report titles or URLs. If you are unsure whether a work exists or of its details, leave it out; fewer correct entries are better than many doubtful ones.
- Where an instruction asks for a fixed number of items, treat it as a target: give fewer rather than pad with weak or uncertain entries.
- Complete every section you are asked for; keep the response dense rather than long-winded.`;

export function buildAcademyPrompt(domain: ArchDomain, sectionId: string): string {
  const domainName = domain.name;
  const guidance = DOMAIN_GUIDANCE[domain.id];
  const focus = guidance
    ? `\n\nDomain focus for ${domainName}: ${guidance.focus}. Core frameworks and standards: ${guidance.frameworks}.`
    : '';
  return (buildSectionPrompt(domainName, sectionId) + focus);
}

function buildSectionPrompt(domainName: string, sectionId: string): string {
  const prompts: Record<string, string> = {

    context: `You are a World-Class ${domainName} expert and Enterprise Architect. Provide a comprehensive CONTEXT guide for ${domainName}.

## 1. Industry & Market Context
- Current state of ${domainName} in the global enterprise landscape
- Market size, growth trends, and adoption statistics
- Key vendors, hyperscalers, and open-source ecosystems
- Major industry analysts' perspectives (Gartner, Forrester, IDC)

## 2. Strategic Importance
- Why enterprises invest in ${domainName}
- Business outcomes and competitive advantages it delivers
- Cost of inaction or poor implementation
- C-suite and board-level relevance

## 3. Evolution & History
- How ${domainName} evolved over time
- Key inflection points and paradigm shifts
- Where we are today vs. where we are heading

## 4. Current Challenges
- Top pain points organisations face
- Skill gaps and talent market realities
- Technology and tooling limitations
- Organisational and cultural barriers to adoption

## 5. Macro Trends & Forces
- Technology convergence shaping this domain (AI, cloud, edge, etc.)
- Regulatory and compliance forces
- Economic and geopolitical influences
- Sustainability and ESG considerations

## 6. Industry Adoption Landscape
| Industry | Adoption Level | Primary Use Cases | Key Challenges |
|---|---|---|---|
(Populate table for 8-10 industries)

Use structured markdown with tables, bullet points, and specific examples. Be comprehensive and specific.`,

    concept: `You are a World-Class ${domainName} expert. Provide a comprehensive CONCEPT guide covering all core concepts of ${domainName}.

## 1. Precise Definition & Scope
- Authoritative definition of ${domainName}
- Scope boundaries — what is IN scope and what is explicitly OUT of scope
- Common misconceptions and how to correct them
- How it differs from adjacent/related domains

## 2. Core Principles & Tenets
- Fundamental architecture principles (list 8-12 with explanations)
- Design philosophy and mindset
- Non-negotiable tenets vs. context-dependent guidelines

## 3. Key Components & Building Blocks
For each component: Name | Purpose | Key Attributes | Interactions
(Cover all primary and supporting components)

## 4. Architectural Patterns & Styles
For each pattern: Name | Intent | When to Use | Trade-offs | Example
(Cover 6-10 key patterns)

## 5. Conceptual Architecture Model
Describe the overall conceptual model using a layered or structured text diagram showing how components relate.

## 6. Maturity Levels
| Level | Name | Characteristics | Capabilities | Typical Organisation |
|---|---|---|---|---|
L1 Initial | L2 Managed | L3 Defined | L4 Quantitatively Managed | L5 Optimised | L6 Autonomous

## 7. Terminology & Glossary
| Term | Definition | Related Terms |
|---|---|---|
(Define 25+ key terms)

Be thorough, precise, and use structured markdown throughout.`,

    relationships: `You are a World-Class ${domainName} and Enterprise Architecture expert. Map all RELATIONSHIPS between ${domainName} and the broader enterprise architecture landscape.

## 1. Position in the EA Landscape
- Where ${domainName} sits across TOGAF layers (Business, Data, Application, Technology)
- ArchiMate perspective mapping (Motivation, Strategy, Business, Application, Technology, Physical, Implementation)
- Relationship to BIAN, BIZBOK, and other frameworks

## 2. Upstream Dependencies (What ${domainName} depends on)
| Dependency Domain | Relationship Type | What It Provides | Coupling Strength |
|---|---|---|---|
(List 8-12 dependencies with explanations)

## 3. Downstream Dependents (What depends on ${domainName})
| Dependent Domain | Relationship Type | What They Consume | Impact of Failure |
|---|---|---|---|
(List 8-12 dependents)

## 4. Complementary Domains (Sibling Relationships)
| Domain | Relationship | Combined Value | Integration Model |
|---|---|---|---|
(List 6-10 complementary domains)

## 5. Full Relationship Matrix
| Architecture Domain | Relationship to ${domainName} | Direction | Strength | Notes |
|---|---|---|---|---|
(Cover all 30 architecture domains from the library)

## 6. Value Chain Position
- Where ${domainName} sits in the enterprise value chain
- How it enables upstream strategy
- How it supports downstream delivery

## 7. Governance Relationships
- Which governance bodies oversee this domain
- Which bodies does it report to
- Which bodies does it consult or advise

Use tables, structured lists, and clear relationship typing throughout.`,

    interconnections: `You are a World-Class ${domainName} technical architect. Document all technical INTERCONNECTIONS within and around ${domainName}.

## 1. Internal Component Interconnections
Describe how internal components connect:
- Component interaction diagrams (text notation)
- Data flows between internal components
- Control flows and orchestration patterns
- Synchronous vs. asynchronous interactions

## 2. External System Integration Points
| System / Domain | Integration Pattern | Protocol / Standard | Data Exchanged | Direction |
|---|---|---|---|---|
(Cover 10-15 key integration points)

## 3. API & Interface Catalogue
| Interface Name | Type | Consumer | Provider | Contract | SLA |
|---|---|---|---|---|---|
(List primary APIs and interfaces)

## 4. Data & Information Flows
- Key data flows entering and leaving the domain
- Data transformation and enrichment points
- Master data and reference data dependencies
- Real-time vs. batch flow patterns

## 5. Event-Driven Interconnections
| Event Name | Producer | Consumers | Schema | Frequency | Criticality |
|---|---|---|---|---|---|
(List 10-15 key events)

## 6. Cross-Cutting Concern Touchpoints
- Security and IAM integration
- Observability and telemetry hooks
- Configuration and secret management
- Service mesh and networking integration
- Feature flag and release management

## 7. Integration Topology (Text Diagram)
Describe the overall interconnection topology using text-based notation showing all major systems, components, and their connections.

## 8. Failure Modes & Cascading Risk
- Critical single points of failure
- Cascading failure scenarios
- Circuit breaker and bulkhead patterns applied

Use tables, structured flow descriptions, and interface definitions throughout.`,

    'knowledge-graph': `You are a World-Class ${domainName} knowledge engineer and Enterprise Architect. Create a comprehensive KNOWLEDGE GRAPH for ${domainName}.

## 1. Entity Catalogue (Nodes)
List every key entity as a node with its definition and category:

### Core Concept Entities
- [EntityName]: Definition | Category | Key Attributes

### Technology & Tool Entities
- [EntityName]: Definition | Category | Key Attributes

### Process & Practice Entities
- [EntityName]: Definition | Category | Key Attributes

### Role & Organisation Entities
- [EntityName]: Definition | Category | Key Attributes

### Standard & Framework Entities
- [EntityName]: Definition | Category | Key Attributes

### Outcome & Metric Entities
- [EntityName]: Definition | Category | Key Attributes

(Define 40+ total entities across all categories)

## 2. Relationship Catalogue (Edges)
Map every typed relationship using the notation:
SourceEntity --[RELATIONSHIP_TYPE]--> TargetEntity : Description

Relationship types to use: DEPENDS_ON, ENABLES, PRODUCES, CONSUMES, GOVERNS, IMPLEMENTS, MONITORS, EXTENDS, REPLACES, INTEGRATES_WITH, PART_OF, MANAGED_BY, DEFINED_BY, MEASURES, TRIGGERS

(Define 60+ typed relationships)

## 3. Knowledge Clusters
Group entities and their relationships into semantic clusters:
- Cluster Name: [entities and their internal relationships]
(Define 6-8 clusters)

## 4. Central Hub Entities
Identify the 5 most connected entities (highest degree nodes) and explain why they are central.

## 5. Key Knowledge Paths
Trace 5 important knowledge paths through the graph:
EntityA → EntityB → EntityC → EntityD
Explanation of what this path represents.

## 6. Knowledge Graph Summary
- Total entities, total relationships
- Graph density and connectivity insights
- Key architectural insights the graph reveals

Produce a comprehensive, structured knowledge graph with clear typed relationships.`,

    ontologies: `You are a World-Class ${domainName} knowledge engineer. Define the complete formal ONTOLOGY for ${domainName}.

## 1. Ontology Metadata
- Ontology Name, Version, Description
- Namespace prefix and URI
- Alignment with standard ontologies (OWL, SKOS, Dublin Core, schema.org)
- License and governance

## 2. Class Hierarchy (Taxonomy)
Define the complete class hierarchy using indented notation:
\`\`\`
owl:Thing
  └── ArchitectureDomain
        └── ${domainName.replace(' Architecture', '')}Domain
              ├── [SubClass]
              │     ├── [SubSubClass]
              │     └── [SubSubClass]
              └── [SubClass]
\`\`\`
(Define 40+ classes with their descriptions)

## 3. Object Properties
| Property Name | Domain Class | Range Class | Inverse | Cardinality | Description |
|---|---|---|---|---|---|
(Define 25+ object properties)

## 4. Data Properties
| Property Name | Domain Class | Data Type | Constraints | Description |
|---|---|---|---|---|
(Define 20+ data properties)

## 5. Named Individuals (Key Instances)
| Individual | Class | Key Properties | Description |
|---|---|---|---|
(List 15+ important named individuals/examples)

## 6. Axioms & Constraints
- Disjointness axioms (mutually exclusive classes)
- Equivalence axioms
- Existential restrictions
- Universal restrictions
- Cardinality constraints
- Key SWRL rules or inference rules

## 7. SKOS Concept Scheme
Define the SKOS thesaurus view:
- Broader/Narrower concept relationships
- Related concept mappings
- Preferred and alternative labels

## 8. Alignment with Industry Standards
- Mapping to TOGAF Content Metamodel
- Mapping to ArchiMate metamodel
- Mapping to domain-specific standards

Use formal notation, structured tables, and be precise with class and property definitions.`,

    'research-papers': `You are a World-Class ${domainName} researcher and Enterprise Architect. Compile a comprehensive RESEARCH PAPERS & PUBLICATIONS guide for ${domainName}.

## 1. Foundational Academic Papers
| Title | Authors | Venue/Journal | Year | Key Contribution | Impact |
|---|---|---|---|---|---|
(List 12-15 foundational papers)

## 2. Industry Standards & Frameworks
| Standard/Framework | Issuing Body | Version/Year | Scope | Relevance to ${domainName} | Access |
|---|---|---|---|---|---|
(List 10-15 key standards)

## 3. Technical Specifications & RFCs
| Specification | Body | Number/ID | Year | Purpose | Relevance |
|---|---|---|---|---|---|
(List 8-12 technical specs)

## 4. Gartner & Analyst Research
| Report Title | Analyst/Firm | Year | Key Findings | Strategic Relevance |
|---|---|---|---|---|
(List 8-10 analyst reports)

## 5. Influential Vendor Whitepapers & Reference Architectures
| Title | Vendor | Year | Key Content | Where to find it |
|---|---|---|---|---|
(List 10-12 vendor publications)

## 6. Seminal Books
| Title | Authors | Publisher | Year | Why Essential | Audience Level |
|---|---|---|---|---|---|
(List 8-10 must-read books)

## 7. Key Conference Proceedings
| Conference | Paper/Topic | Year | Key Insight |
|---|---|---|---|
IEEE, ACM, O'Reilly, KubeCon, re:Invent, etc. — list 10+

## 8. Open Source Projects & Documentation
| Project | Maintainer | Purpose | Home (organisation or foundation) | Maturity |
|---|---|---|---|---|
(List 8-10 key open source projects)

## 9. Online Communities & Learning Resources
- Key blogs, newsletters, and websites
- Community Slack/Discord channels
- Online courses and certifications
- YouTube channels and podcasts

## 10. Research Roadmap
- Open research questions in this domain
- Emerging areas being actively studied
- Gaps in current literature

Produce a reference guide with specific, real titles. Include only works you are confident exist; if a detail such as the year is uncertain, write "n/a" rather than guess. Do not give URLs.`,

    'best-practices': `You are a World-Class ${domainName} practitioner and Enterprise Architect. Document comprehensive BEST PRACTICES for ${domainName}.

## 1. Architecture Design Best Practices
| Practice | Description | Rationale | Anti-Pattern to Avoid |
|---|---|---|---|
(List 12-15 specific design best practices)

## 2. Implementation Best Practices
| Practice | Description | How To Apply | Common Pitfall |
|---|---|---|---|
(List 12-15 implementation best practices)

## 3. Security Best Practices
| Control | Practice | Standard/Framework | Priority |
|---|---|---|---|
(List 10-12 security best practices mapped to standards)

## 4. Operational Best Practices
| Area | Practice | Tooling | KPI |
|---|---|---|---|
(List 10-12 operational best practices)

## 5. Governance Best Practices
- Decision rights and RACI clarity
- Architecture review process
- Standards enforcement mechanisms
- Exception and waiver management
- Metrics and scorecard

## 6. Team & Organisation Best Practices
| Practice | Rationale | Implementation | Success Indicator |
|---|---|---|---|
(List 8-10 org/team best practices)

## 7. Anti-Patterns Catalogue
| Anti-Pattern | Description | Consequences | Corrective Action |
|---|---|---|---|
(List 12-15 specific anti-patterns)

## 8. Pattern Catalogue (What TO Do)
| Pattern | Intent | Context | Solution | Trade-offs |
|---|---|---|---|---|
(List 10-12 recommended patterns)

## 9. Maturity Progression Best Practices
What to focus on at each maturity level:
| Level | Name | Key Practices | Quick Wins | Avoid |
|---|---|---|---|---|

## 10. Golden Rules (Top 10)
The 10 non-negotiable rules every practitioner must follow in ${domainName}.

## 11. Lessons Learned from the Field
- Common war stories and hard-learned lessons
- What succeeds vs. fails in practice
- Unexpected challenges and how to navigate them

Produce specific, actionable best practices with concrete examples and clear rationale.`,

    checklist: `You are a World-Class ${domainName} practitioner. Create a COMPREHENSIVE CHECKLIST for ${domainName} covering every phase and dimension.

## 1. Architecture Design Checklist
### Strategy & Vision
- [ ] [Specific actionable item with acceptance criteria]
(15-20 items)

### Design Principles
- [ ] [Specific item]
(10-15 items)

### Architecture Decisions
- [ ] [Specific item]
(10-15 items)

## 2. Implementation Readiness Checklist
### People & Skills
- [ ] [Specific item]
(8-10 items)

### Process & Tooling
- [ ] [Specific item]
(10-12 items)

### Infrastructure & Platform
- [ ] [Specific item]
(10-12 items)

## 3. Security & Compliance Checklist
### Security Controls
- [ ] [Specific item mapped to NIST/ISO control]
(12-15 items)

### Compliance & Regulatory
- [ ] [Specific item]
(8-10 items)

### Data Protection
- [ ] [Specific item]
(8-10 items)

## 4. Governance Checklist
- [ ] [Specific item]
(12-15 items covering: decision rights, ARB, standards, policies, exceptions)

## 5. Operations Readiness Checklist
### Monitoring & Observability
- [ ] [Specific item]
(10-12 items)

### Incident & Change Management
- [ ] [Specific item]
(8-10 items)

### Capacity & Performance
- [ ] [Specific item]
(6-8 items)

## 6. Review & Validation Checklist
- [ ] [Specific item]
(12-15 items)

## 7. Maturity Assessment Checklist
For each maturity level, list 5-8 evidence criteria:
### L1 Initial
- [ ] Evidence item
### L2 Managed
- [ ] Evidence item
### L3 Defined
- [ ] Evidence item
### L4 Quantitatively Managed
- [ ] Evidence item
### L5 Optimised
- [ ] Evidence item
### L6 Autonomous
- [ ] Evidence item

## 8. Go-Live / Production Readiness Checklist
- [ ] [Specific item]
(15-20 items)

## 9. Post-Implementation Review Checklist
- [ ] [Specific item]
(10-12 items)

Each checklist item must be:
- Specific and actionable (not vague)
- Testable / verifiable
- Include brief rationale where non-obvious
Make this the definitive practitioner checklist for ${domainName}.`,
  };

  return prompts[sectionId] ?? `Provide a comprehensive ${sectionId} guide for ${domainName} using structured markdown with tables, examples, and actionable content.`;
}
