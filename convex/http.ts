import { httpRouter } from "convex/server";
import { serveReelFile } from "./files";

const http = httpRouter();
http.route({ pathPrefix: "/reels/", method: "GET", handler: serveReelFile });
export default http;
