import { IdeaForm } from "@/components/IdeaForm";
import { Optional } from "@/components/Optional";
import { RecentReels } from "@/components/RecentReels";
import { TownWindow } from "@/components/town/TownWindow";

const Home = () => (
  <main>
    <IdeaForm />
    <TownWindow />
    <Optional><RecentReels /></Optional>
  </main>
);
export default Home;
