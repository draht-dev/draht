---
name: ddd-workflow
description: Domain-driven design discipline — bounded contexts, ubiquitous language, aggregates, domain events, context maps, and how the .planning/DOMAIN.md file drives code structure and naming. Use in projects with .planning/DOMAIN.md when modelling a domain, naming domain concepts, or placing code in a bounded context.
---

# DDD Workflow

Draht embeds domain-driven design into project initialization, planning, and execution. The `.planning/DOMAIN.md` file is the single source of truth for domain concepts.

## .planning/DOMAIN.md Structure

```markdown
## Bounded Contexts
- **Billing** — everything about invoices, payments, subscriptions
- **Catalog** — products, pricing, availability
- **Fulfillment** — order processing, shipping, returns

## Ubiquitous Language
- **Invoice** — a document requesting payment for delivered goods or services
- **Order** — a customer's request to purchase goods, before fulfillment
- **Line Item** — a single row on an invoice or order
- **SKU** — a unique identifier for a product variant in the catalog

## Context Map
- Billing ← Catalog (downstream — billing reads product info)
- Fulfillment ← Billing (downstream — fulfillment needs invoice status)
- Shared kernel: Money, TaxRate (used by Billing and Fulfillment)

## Aggregates
### Billing
- Invoice (root) — LineItem, Payment
- Subscription (root) — BillingCycle

### Catalog
- Product (root) — Variant, Price

## Domain Events
- `InvoiceIssued` — Billing → Fulfillment, Notification
- `PaymentReceived` — Billing → Notification
- `OrderShipped` — Fulfillment → Notification, Customer
```

Hooks parse this file: `gsd-pre-execute.cjs` fails without the `## Bounded Contexts` and `## Ubiquitous Language` headings, and the quality gate flags PascalCase types in changed code that are not glossary terms (written `**Term**`, `- Term:`, or `| Term |` under Ubiquitous Language).

## Rules

### 1. Bounded contexts shape the code
- File/module structure mirrors bounded contexts: `src/billing/`, `src/catalog/`, `src/fulfillment/`; each context owns its aggregates, value objects, services, and domain events
- Domain rules live in the domain layer (entity methods or pure domain functions), not in handlers or controllers
- No direct cross-context imports or calls, such as `import { ... } from '../billing/...'` in `src/fulfillment/` — go through a domain event or an ACL adapter

### 2. Code uses the ubiquitous language
- Names of domain concepts — classes, methods, variables — use the glossary terms
- If you need a new domain term, update `DOMAIN.md` **first**, then write the code
- Technical names that denote no domain concept (helpers, generic types such as `NonEmpty<T>`) are not domain terms; under strict `tddMode` the quality gate still fails on any new type name missing from the glossary, so list them there in strict projects

### 3. Shared kernel is explicit
- If two contexts must share a type (e.g. `Money`, `TaxRate`), put it in `src/shared/` and document it in the Context Map
- Prefer duplication over coupling when in doubt — a shared-kernel change affects every context that uses it

## Drift Check

After each phase, run `draht-tools graph-clusters` and compare the map's clusters/contexts against `DOMAIN.md` — a new cluster or a cluster spanning two contexts means the code drifted from the model. Reconcile `DOMAIN.md` first, then the code.

## Extracting Domain from Existing Code

When running `/init-project` or `/map-codebase` on a codebase that wasn't built with DDD:

1. Surface candidate contexts from the map: `draht-tools graph-clusters` for code groupings + `draht-tools graph-context <dir>` to orient each. Clusters are structural (import topology), not semantic — confirm with a human before equating a cluster with a bounded context.
2. Seed entity and value-object candidates from GRAPH_REPORT.md and `draht-tools graph-query` instead of grepping for PascalCase names.
3. Write `DOMAIN.md` with what you found and what should exist; later phases refactor toward it.

## When to Update DOMAIN.md

- During `/discuss-phase` when gray areas reveal missing concepts
- After `/verify-work` when the reviewer agent flags domain language drift
- Whenever a refactor reveals that existing names don't match reality
