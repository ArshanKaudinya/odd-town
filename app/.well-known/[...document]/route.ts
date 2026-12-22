import { oauthMetadataResponse } from "@modelcontextprotocol/server";
import { connectorAddress, signInMetadata } from "@/lib/connector/access";

/** Tells an app that wants to use the connector where people sign in. */
const answer = async (request: Request) =>
  oauthMetadataResponse(request, { oauthMetadata: await signInMetadata(), resourceServerUrl: connectorAddress() }) ?? new Response("There is nothing here.", { status: 404 });

export { answer as GET, answer as OPTIONS };
