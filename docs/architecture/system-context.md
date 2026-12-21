# System context

| Participant | Interaction | Boundary |
| --- | --- | --- |
| Manager | Registers assets, records inspections, requests work and administers membership | Selected organization and active grant |
| Viewer | Reads assets, locations, histories and work requests | Current membership determines scope |
| Host operator | Provisions the first manager and performs verified recovery | Trusted terminal with direct management command access |
| Device holder | Controls the browser profile where drafts are stored | Device access can expose displayed data |
| Optional map provider | Receives tile requests when configured | Can infer the viewed region |

The server treats browser-provided roles, identifiers and imported geometry as untrusted. An organization identifier in a URL selects a resource and still requires an active grant. Direct database access bypasses application checks and belongs to the operator trust boundary.

There is no automatic transfer to external registries, partner portals or public dashboards. Evaluate future transfers through the [integration plan](../interoperability/integration-strategy.md).
