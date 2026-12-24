import { IdeaForm } from "@/components/IdeaForm";
import { Optional } from "@/components/Optional";
import { RecentReels } from "@/components/RecentReels";

const Home = () => (
  <main>
    <IdeaForm />
    <Optional><RecentReels /></Optional>
  </main>
);
export default Home;
