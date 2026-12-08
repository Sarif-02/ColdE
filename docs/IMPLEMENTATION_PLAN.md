# Recovery implementation plan

1. Preserve checkout and record lint, build, dependency audit and dual-theme browser fixtures. Test locally with production integrations disconnected.
2. Replace the discovery-to-send loop with campaign-local schedule decisions, authenticated dry runs, persisted skip results and an approved-message queue. Reserve allowance and lease work in one transaction. Treat uncertain sends as requiring review.
3. Separate business metadata from contacts. Require attributed evidence for website judgments. Measure Overture in five small geographic samples. Keep provider limitations visible.
4. Import/manual entry, review provenance, eligibility, scoped suppression, correction and deletion. Make explicit content approval the only way to queue a message.
5. Protect credentials, state, client profile columns and outbound access. Persist provider identifiers. Only synchronize replies for mailboxes granting the relevant scope.
6. Centralize plans and establish an atomic subscription gate. Integrate test-mode checkout, portal and signed events. Keep real account eligibility as an operator acceptance item.
7. Integrate these operations into current dashboard controls and test before/after views. Record actual results and gaps. Defer optional integrations behind verified core stability.
8. Before production, reconcile actual DDL with migrations in a disposable copy, verify tenant roles, exercise controlled provider accounts, rehearse queue cutover and rollback, then obtain approval. Retain GitHub scheduling until explicit cutover.
