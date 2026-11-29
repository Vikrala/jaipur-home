# Model Routing

## Required launch path

1. Create a launch request from `studio-control/templates/specialist-launch-request.json`.
2. Obtain the actual model list from the current agent environment. The model IDs in the project policy are configuration, not a required agent platform.
3. Run `studio-control/scripts/model_router.py` with one `--available-model` value for each actual model.
4. If output is `premium-consent-required`, show its `consent_packet` and wait for explicit user approval. Record an approved copy of the consent template in `studio-control/model-consents.json` with a 30-minute expiry.
5. Re-run the router. Only `launch-allowed` can start a specialist.
6. At actual launch, re-run with `--consume-consent` for a premium agent. Record the outcome in `studio-control/agent-runs/`.

The router does not start a specialist itself. The Design Director must pass its exact `model` and `reasoning_effort` through the environment's specialist-launch mechanism. If that mechanism cannot accept both explicit values, handle the work without a specialist.

## Policy

The active model IDs, priorities, reasoning efforts and tiers are defined in `studio-control/model-policy.json`. Use that file and the router output as the source of truth; do not copy model IDs into instructions or substitute an unlisted model. Routine documentation, standard design review, complex coordination and high-risk reviews have separate routing rules. A rule is blocked when none of its configured models is available. Update the policy and router deliberately if moving the workflow to an environment with different models; validate the routing before launching a specialist.

Any high, xhigh, max or ultra reasoning effort is premium even on another model. These are workflow tiers, not claimed price estimates.

## Invocation

Within this repository, read the root `AGENTS.md` and [`../SKILL.md`](../SKILL.md) before design-delivery work. If the environment supports skill registration, it may register the same project workflow. In an environment without skill support, read these files directly. A session outside this repository needs explicit access to the project artifacts.
