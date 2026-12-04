# WorkOS host package

This is the reproducible host shape for one Node process. It does not purchase a server, open a port on the public internet, or create a real organization.

```text
NODE = 24
PNPM = 11.15.1
START = apps/api/node_modules/.bin/tsx src/index.ts
STATIC = pnpm build
BIND = 127.0.0.1
PROXY = Caddyfile.example
SERVICE = workos-api.service
BACKUP = quiesced-backup.sh
```

The unit runs the existing `tsx` entry as its main process, so SIGTERM reaches the handler that releases the runtime lease. No Docker, PostgreSQL, Redis, or Kubernetes.

The service user is `workos`. Copy `env.example` to `/etc/workos/workos.env`, mode 0640, group `workos`. The cloud root and the backup root are mode 0700 and owned by `workos`. The unit umask is 0077. Fill the secrets there. The filled file stays out of Git.

`quiesced-backup.sh` stops the service, runs `cloud:backup`, and checks every manifest hash. It starts the service again when the copy fails, the hash check fails, or the copy is valid. It does not upload the backup and it does not restore over the live root. A POSIX shell proved that control flow. Linux systemd and SIGTERM on a real host are still unverified. Until that host check passes, do not enable an unattended timer.

The local synthetic proof is `node scripts/activation-readiness.mjs`. It uses a new root outside Git and does not use company records.

Procedure and Owner decisions: `docs/architecture/R05_HUB_MEDIA_ACTIVATION_V1.md`.
