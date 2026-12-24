import type { Metadata } from "next";
import { ClaudeConnection } from "@/components/ClaudeConnection";
import { Settings } from "@/components/Settings";
import { claudeCanSignIn, connectorAddress } from "@/lib/connector/access";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

const SettingsPage = async () => (
  <Settings>
    {await claudeCanSignIn() && <ClaudeConnection address={connectorAddress().href} />}
  </Settings>
);
export default SettingsPage;
