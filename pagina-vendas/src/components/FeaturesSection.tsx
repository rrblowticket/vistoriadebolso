import { CheckCircle2, ClipboardList, Eye, Layers, Smartphone, Timer, TrendingDown } from "lucide-react";
import salesPage from "@/config/sales-page.json";

const iconMap: Record<string, typeof Eye> = {
  eye: Eye,
  layers: Layers,
  smartphone: Smartphone,
  check: CheckCircle2,
  clipboard: ClipboardList,
  timer: Timer,
  trendingDown: TrendingDown,
};

const FeaturesSection = () => {
  const { features } = salesPage;

  return (
    <section
      id="secao-3"
      className="w-full px-4 py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-primary, #146348)",
        color: "var(--pv-primary-text, #FFFFFF)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto" style={{ maxWidth: "var(--pv-container)" }}>
        <h2
          className="text-center text-[30px] leading-[1.1] tracking-[-0.02em] text-white sm:text-[44px] lg:text-[50px]"
          style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
        >
          {features.title}
        </h2>

        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
          {features.items.map((item) => {
            const IconComp = iconMap[item.icon] ?? CheckCircle2;
            const isImagePath = item.icon.startsWith("/") || item.icon.startsWith("http");

            return (
              <div
                key={item.text}
                className="flex items-center gap-4 rounded-[14px] border border-black/5 bg-white p-5 text-[#152126] shadow-[0_8px_22px_rgba(0,0,0,0.1)] transition-transform duration-200 hover:scale-[1.01]"
              >
                {isImagePath ? (
                  <img
                    src={item.icon}
                    alt=""
                    width={48}
                    height={48}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: "var(--pv-primary, #146348)" }}
                  >
                    <IconComp className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <span className="text-base font-semibold leading-snug sm:text-lg">{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
