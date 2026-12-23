import type { contract } from '@freecrawl/contracts';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import { appFetch } from './session.client';

const link = new RPCLink({
  url: () => `${window.location.origin}/app/api/rpc`,
  fetch: (request, init) => appFetch(request, init),
});

export const rpc: ContractRouterClient<typeof contract> =
  createORPCClient(link);
