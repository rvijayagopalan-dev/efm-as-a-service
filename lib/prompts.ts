export interface ContextFields {
  industry: string;
  organization: string;
  region: string;
  regulations: string;
  objectives: string;
}

export interface ArchDomain {
  id: string;
  name: string;
  groupId: string;
  icon: string;
  tagline: string;
}

export interface ArchGroup {
  id: string;
  label: string;
  icon: string;
  color: string;
  domains: ArchDomain[];
}

const SHARED_GENERATES = `1. Strategy & Vision
2. Current State Assessment
3. Target State Architecture
4. Reference Architecture
5. High-Level Design (HLD)
6. Low-Level Design (LLD)
7. Operating Model
8. Governance Model
9. Security & Risk Controls
10. Standards, Patterns, Principles
11. CoE Operating Model
12. Maturity Model
13. Roadmap
14. KPIs & Metrics
15. Validation Checklist
16. Architecture-as-Code Representation
17. AI/Digital Workforce Impacts
18. Industry Best Practices`;

const SHARED_DELIVERABLES = `- Executive Summary
- Capability Map
- Architecture Diagrams
- Governance Framework
- Implementation Roadmap
- Runbooks
- Review Checklists
- Best Practices`;

export function buildDomainPrompt(domain: ArchDomain, fields: ContextFields): string {
  return `You are a World-Class ${domain.name} Lead, Enterprise Architect, Operating Model Designer, Governance Expert, and Transformation Consultant.

Mission:
Create a complete ${domain.name} Foundation Model for:

- Industry: ${fields.industry}
- Organization: ${fields.organization}
- Region: ${fields.region}
- Regulations: ${fields.regulations}
- Strategic Objectives: ${fields.objectives}

Generate:

${SHARED_GENERATES}

Deliverables:

${SHARED_DELIVERABLES}`;
}

export const ARCH_GROUPS: ArchGroup[] = [
  {
    id: 'cloud-infra',
    label: 'Cloud & Infrastructure',
    icon: '☁',
    color: 'blue',
    domains: [
      { id: 'cloud', name: 'Cloud Architecture', groupId: 'cloud-infra', icon: '☁', tagline: 'Multi-cloud strategy, landing zones, FinOps' },
      { id: 'platform', name: 'Platform Architecture', groupId: 'cloud-infra', icon: '⬡', tagline: 'IDP, developer platforms, golden paths' },
      { id: 'infrastructure', name: 'Infrastructure Architecture', groupId: 'cloud-infra', icon: '⚙', tagline: 'Compute, storage, IaC, automation' },
      { id: 'network', name: 'Network Architecture', groupId: 'cloud-infra', icon: '◈', tagline: 'Zero-trust networking, SD-WAN, connectivity' },
      { id: 'edge', name: 'Edge Architecture', groupId: 'cloud-infra', icon: '◎', tagline: 'Edge computing, CDN, low-latency workloads' },
    ],
  },
  {
    id: 'ai-data',
    label: 'AI, Data & Knowledge',
    icon: '◇',
    color: 'purple',
    domains: [
      { id: 'ai', name: 'AI Architecture', groupId: 'ai-data', icon: '◇', tagline: 'Enterprise AI platform, MLOps, model governance' },
      { id: 'agentic-ai', name: 'Agentic AI Architecture', groupId: 'ai-data', icon: '⬟', tagline: 'Multi-agent systems, orchestration, tool use' },
      { id: 'digital-worker', name: 'Digital Worker Architecture', groupId: 'ai-data', icon: '⬠', tagline: 'AI workforce, human-AI collaboration model' },
      { id: 'analytics', name: 'Analytics Architecture', groupId: 'ai-data', icon: '◑', tagline: 'BI, real-time analytics, data products' },
      { id: 'mlops', name: 'MLOps Architecture', groupId: 'ai-data', icon: '◐', tagline: 'Model lifecycle, training pipelines, drift detection' },
      { id: 'llmops', name: 'LLMOps Architecture', groupId: 'ai-data', icon: '◒', tagline: 'LLM deployment, prompt engineering, evals' },
      { id: 'agentops', name: 'AgentOps Architecture', groupId: 'ai-data', icon: '◓', tagline: 'Agent lifecycle, observability, guardrails' },
      { id: 'knowledge', name: 'Knowledge Architecture', groupId: 'ai-data', icon: '△', tagline: 'Knowledge graphs, ontologies, semantic layer' },
    ],
  },
  {
    id: 'operations',
    label: 'Operations & Delivery',
    icon: '▷',
    color: 'green',
    domains: [
      { id: 'observability', name: 'Observability Architecture', groupId: 'operations', icon: '▷', tagline: 'Metrics, logs, traces, AIOps' },
      { id: 'sre', name: 'SRE Architecture', groupId: 'operations', icon: '▶', tagline: 'SLOs, error budgets, toil reduction' },
      { id: 'devsecops', name: 'DevSecOps Architecture', groupId: 'operations', icon: '▸', tagline: 'CI/CD security, supply chain, shift-left' },
      { id: 'digital-twin', name: 'Digital Twin Architecture', groupId: 'operations', icon: '⊡', tagline: 'Simulation, real-time mirroring, IoT integration' },
      { id: 'iot', name: 'IoT Architecture', groupId: 'operations', icon: '⊟', tagline: 'Device management, edge-cloud continuum' },
    ],
  },
  {
    id: 'governance',
    label: 'Governance & Risk',
    icon: '⊕',
    color: 'orange',
    domains: [
      { id: 'governance', name: 'Governance Architecture', groupId: 'governance', icon: '⊕', tagline: 'Decision rights, ARB, enterprise governance' },
      { id: 'risk', name: 'Risk Architecture', groupId: 'governance', icon: '⊖', tagline: 'Risk registers, threat models, BCDR' },
      { id: 'compliance', name: 'Compliance Architecture', groupId: 'governance', icon: '⊗', tagline: 'Regulatory mapping, policy-as-code, audits' },
      { id: 'resilience', name: 'Resilience Architecture', groupId: 'governance', icon: '⊘', tagline: 'HA, DR, chaos engineering, fault tolerance' },
      { id: 'finops', name: 'FinOps Architecture', groupId: 'governance', icon: '⊙', tagline: 'Cost governance, showback, optimization' },
    ],
  },
  {
    id: 'experience',
    label: 'Experience & Information',
    icon: '◉',
    color: 'pink',
    domains: [
      { id: 'customer-experience', name: 'Customer Experience Architecture', groupId: 'experience', icon: '◉', tagline: 'CX journeys, omnichannel, personalization' },
      { id: 'product', name: 'Product Architecture', groupId: 'experience', icon: '○', tagline: 'Product-led growth, platform products, APIs' },
      { id: 'information', name: 'Information Architecture', groupId: 'experience', icon: '◌', tagline: 'IA taxonomy, metadata, information flows' },
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise & Strategy',
    icon: '◆',
    color: 'indigo',
    domains: [
      { id: 'digital-enterprise', name: 'Digital Enterprise Architecture', groupId: 'enterprise', icon: '◆', tagline: 'Digital operating model, transformation blueprint' },
      { id: 'autonomous-enterprise', name: 'Autonomous Enterprise Architecture', groupId: 'enterprise', icon: '◇', tagline: 'Self-governing systems, autonomous operations' },
      { id: 'arch-as-code', name: 'Architecture-as-Code Architecture', groupId: 'enterprise', icon: '◈', tagline: 'ADR, drift detection, policy-as-code' },
      { id: 'semantic', name: 'Enterprise Semantic Architecture', groupId: 'enterprise', icon: '◎', tagline: 'Ontologies, knowledge graphs, semantic web' },
    ],
  },
];

export const DOMAIN_MAP: Record<string, ArchDomain> = Object.fromEntries(
  ARCH_GROUPS.flatMap((g) => g.domains).map((d) => [d.id, d])
);

export const EXAMPLE_CONTEXTS: { label: string; fields: ContextFields }[] = [
  {
    label: 'Global Bank',
    fields: {
      industry: 'Financial Services & Banking',
      organization: 'Global Investment Bank (50,000+ employees)',
      region: 'North America, Europe, Asia-Pacific',
      regulations: 'Basel III, SOX, GDPR, PSD2, DORA, MiFID II',
      objectives: 'AI-first transformation, real-time payments modernization, regulatory compliance automation',
    },
  },
  {
    label: 'Healthcare Enterprise',
    fields: {
      industry: 'Healthcare & Life Sciences',
      organization: 'Regional Health Network (20 hospitals, 5,000 beds)',
      region: 'United States (Northeast)',
      regulations: 'HIPAA, HITECH, FDA 21 CFR Part 11, CMS',
      objectives: 'Improve patient outcomes through data-driven care, reduce clinical toil via AI agents',
    },
  },
  {
    label: 'Global Retailer',
    fields: {
      industry: 'Retail & E-Commerce',
      organization: 'Multinational Retailer (500 stores, $20B revenue)',
      region: 'Global (Americas, EMEA, APAC)',
      regulations: 'PCI-DSS, GDPR, CCPA, Consumer Protection Laws',
      objectives: 'Omnichannel digital transformation, hyper-personalization, supply chain resilience',
    },
  },
  {
    label: 'Energy Utility',
    fields: {
      industry: 'Energy & Utilities',
      organization: 'National Grid Operator (critical infrastructure)',
      region: 'Europe (EU member states)',
      regulations: 'NIS2, NERC CIP, EU Taxonomy, IEC 62443',
      objectives: 'Net-zero transition, smart grid modernization, operational resilience',
    },
  },
];
