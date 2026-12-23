import Hero from "@/components/hero/Hero";
import AnchorLanding from "@/components/journey/AnchorLanding";
import CalmChapter from "@/components/journey/CalmChapter";
import ContactChapter from "@/components/journey/ContactChapter";
import Menu from "@/components/journey/Menu";
import MiradorChapter from "@/components/journey/MiradorChapter";
import ProjectsChapter from "@/components/journey/ProjectsChapter";
import ResearchChapter from "@/components/journey/ResearchChapter";
import ProjectsFocus from "@/components/journey/ProjectsFocus";
import Reveals from "@/components/journey/Reveals";
import WhoIAm from "@/components/journey/WhoIAm";
import LensBackdrop from "@/components/lens/LensBackdrop";
import { withBase } from "@/lib/withBase";

// The lens journey: one fixed lens behind the page, seven chapters in front of it (data-stage 0-6 drive the camera).
export default function Home() {
  return (
    <>
      <Menu />
      <main>
        <LensBackdrop posterSrc={withBase("/hero-poster.jpg")} portraitPosterSrc={withBase("/hero-poster-portrait.jpg")} />
        <Hero />
        <WhoIAm />
        <ResearchChapter />
        <MiradorChapter />
        <ProjectsChapter />
        <CalmChapter />
        <ContactChapter />
      </main>
      <Reveals />
      <AnchorLanding />
      <ProjectsFocus />
    </>
  );
}
