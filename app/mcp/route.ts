import { createMcpHandler, getOAuthProtectedResourceMetadataUrl, requireBearerAuth } from "@modelcontextprotocol/server";
import { authKitVerifier, connectorAddress } from "@/lib/connector/access";
import { buildConnector } from "@/lib/connector/tools";

/** Waiting for a reel takes the longest. */
export const maxDuration = 60;

const connector = createMcpHandler(({ authInfo }) => buildConnector(authInfo!.token));

const answer = async (request: Request) => {
  const address = connectorAddress();
  const pass = await requireBearerAuth({ verifier: authKitVerifier(), expectedResource: address, resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(address) })(request);
  return pass instanceof Response ? pass : connector.fetch(request, { authInfo: pass });
};

export { answer as GET, answer as POST, answer as DELETE };
