import type { Metadata } from "next";
import { ReelView } from "@/components/reel/ReelView";

export const metadata: Metadata = { title: "Reel" };

const ReelPage = async ({ params }: { params: Promise<{ id: string }> }) => <ReelView address={(await params).id} />;
export default ReelPage;
