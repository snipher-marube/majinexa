# Domain model

Proposed membership connects a user to an organization and role. Each asset belongs to one organization and has many inspections. Incidents can lead to work orders.

Migration accounts.0002 introduces organizations, unique memberships and grant history. A manager may add a viewer or manager to their own organization through grant_membership. An audit insertion failure must roll back the grant. The first manager needs a trusted bootstrap process. Direct ORM writes bypass service policy. No membership endpoint is enabled. Managers may revoke another membership within the same organization. Self-revocation is denied. Managers can create units and viewers can list them.
