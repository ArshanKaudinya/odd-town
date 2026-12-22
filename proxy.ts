import { authkitProxy } from "@workos-inc/authkit-nextjs";

export default authkitProxy();

/** Every page and route, but not built assets or files in `public`. */
export const config = { matcher: ["/((?!_next|.*\\..*).*)"] };
