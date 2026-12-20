# Data architecture

Use PostgreSQL with PostGIS. Scope uniqueness by organization and use UUIDs for offline records. Check parent tenancy on writes and restrict exports to authorized rows.

accounts.0001_initial creates the custom UUID user with Django permission relationships. Apply before adding application tables. No existing user data is assumed. The local Compose role is for development and test database creation only.
