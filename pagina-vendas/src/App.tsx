import { useCallback, useState } from "react";
import { getThemeCssVars } from "@/lib/theme";
import AnnouncementBar from "@/components/AnnouncementBar";
import HeroSection from "@/components/HeroSection";
import CarouselSection from "@/components/CarouselSection";
import FeaturesSection from "@/components/FeaturesSection";
import PainTimerSection from "@/components/PainTimerSection";
import IdealForYouSection from "@/components/IdealForYouSection";
import PackageSection from "@/components/PackageSection";
import BonusSection from "@/components/BonusSection";
import PricingSection from "@/components/PricingSection";
import GuaranteeSection from "@/components/GuaranteeSection";
import FAQSection from "@/components/FAQSection";
import Footer from "@/components/Footer";
import ScrollOfferNudge from "@/components/ScrollOfferNudge";
import UpsellModal from "@/components/UpsellModal";
import ExitOfferModal from "@/components/ExitOfferModal";

const App = () => {
  const [isUpsellOpen, setIsUpsellOpen] = useState(false);
  const [upsellTriggerEl, setUpsellTriggerEl] = useState<HTMLElement | null>(null);
  const [isExitOfferOpen, setIsExitOfferOpen] = useState(false);
  const [exitTriggerEl, setExitTriggerEl] = useState<HTMLElement | null>(null);

  const handleOpenUpsell = useCallback((triggerEl: HTMLButtonElement | null) => {
    setUpsellTriggerEl(triggerEl);
    setIsUpsellOpen(true);
  }, []);
  const handleCloseUpsell = useCallback(() => setIsUpsellOpen(false), []);

  const handleOpenExitOffer = useCallback((triggerEl?: HTMLElement | null) => {
    setExitTriggerEl(triggerEl ?? null);
    setIsExitOfferOpen(true);
  }, []);
  const handleCloseExitOffer = useCallback(() => setIsExitOfferOpen(false), []);

  return (
    <div style={getThemeCssVars()} className="min-h-screen w-full overflow-x-hidden">
      <main>
        <AnnouncementBar />
        <HeroSection />
        <CarouselSection />
        <FeaturesSection />
        <PainTimerSection />
        <IdealForYouSection />
        <PackageSection />
        <BonusSection />
        <PricingSection onSelectBasic={handleOpenUpsell} />
        <GuaranteeSection />
        <FAQSection />
        <Footer />
      </main>

      <ScrollOfferNudge
        hiddenByModal={isUpsellOpen || isExitOfferOpen}
        onOpenExitOffer={handleOpenExitOffer}
      />
      <UpsellModal
        open={isUpsellOpen}
        onClose={handleCloseUpsell}
        returnFocusTo={upsellTriggerEl}
      />
      <ExitOfferModal
        open={isExitOfferOpen}
        blocked={isUpsellOpen}
        onOpen={() => handleOpenExitOffer(null)}
        onClose={handleCloseExitOffer}
        returnFocusTo={exitTriggerEl}
      />
    </div>
  );
};

export default App;
