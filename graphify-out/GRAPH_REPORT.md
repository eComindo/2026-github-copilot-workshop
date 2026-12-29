# Graph Report - .  (2026-12-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 110 nodes · 153 edges · 15 communities (11 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `50549086`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]

## God Nodes (most connected - your core abstractions)
1. `api` - 7 edges
2. `getPurchaseOrderById()` - 6 edges
3. `createPurchaseOrder()` - 6 edges
4. `getRequisitionById()` - 6 edges
5. `createRequisition()` - 5 edges
6. `buildApp()` - 4 edges
7. `submitPurchaseOrder()` - 4 edges
8. `config` - 3 edges
9. `listPurchaseOrders()` - 3 edges
10. `getOpenPoLines()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `start()` --calls--> `buildApp()`  [EXTRACTED]
  backend/src/server.js → backend/src/app.js

## Import Cycles
- None detected.

## Communities (15 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (7): errorMessage, items, api, openLine, RouterLinkStub, order, RouterLinkStub

### Community 1 - "Community 1"
Cohesion: 0.23
Nodes (9): createPoNumber(), createPurchaseOrder(), getOpenPoLines(), getPurchaseOrderById(), listPurchaseOrders(), mapHeader(), mapLine(), submitPurchaseOrder() (+1 more)

### Community 2 - "Community 2"
Cohesion: 0.30
Nodes (9): approveRequisition(), createPrNumber(), createRequisition(), getRequisitionById(), getRequisitionOpenLines(), listRequisitions(), mapHeader(), submitRequisition() (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.25
Nodes (5): purchaseOrderRoutes(), requisitionRoutes(), buildApp(), config, start()

### Community 4 - "Community 4"
Cohesion: 0.27
Nodes (3): router, routes, RouterLinkStub

### Community 5 - "Community 5"
Cohesion: 0.22
Nodes (7): errorMessage, estimatedTotal, formattedTotal, handleAction(), selectedLines, statusMessage, validateForm()

### Community 6 - "Community 6"
Cohesion: 0.29
Nodes (5): addLine(), emptyLine(), errorMessage, form, router

### Community 7 - "Community 7"
Cohesion: 0.33
Nodes (5): createBodies, purchaseOrderBody, quantity, requisitionBody, text

## Knowledge Gaps
- **24 isolated node(s):** `00-init-mvp-db.sh script`, `router`, `errorMessage`, `form`, `items` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api` connect `Community 0` to `Community 4`, `Community 6`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **What connects `00-init-mvp-db.sh script`, `router`, `errorMessage` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.13450292397660818 - nodes in this community are weakly interconnected._