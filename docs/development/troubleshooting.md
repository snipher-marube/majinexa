# Troubleshooting

If readiness fails, check docker compose ps and database credentials, then verify PostGIS_Version() in the configured database. Preserve volumes during diagnosis.

## Development servers

- If port 8000 is occupied by your Django server, run make frontend alone. Otherwise choose a free port using BACKEND_PORT.
- If Vite reports a command lock, use the existing Vite server or stop it in its terminal before restarting.
- If pnpm is missing, ensure pnpm 10.34.10 is on PATH or in .tools/bin. Run make setup to populate node_modules.
- If Docker access fails, verify docker compose ps works under your account. The frontend can start independently but sign-in requires Django.
