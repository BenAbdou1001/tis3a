# تسعة · tis3a

مُتّسَعٌ لما يهمّ. Make room for what matters.

One API (`apps/api`), a web dashboard (`apps/web`) and a mobile app (`apps/mobile`). Start with [AGENTS.md](AGENTS.md).

```sh
nvm use            # Node 24
pnpm install
docker compose up -d
pnpm dev           # API :4000 + web :3000
pnpm check         # the one gate
```
