import salesPage from "@/config/sales-page.json";

const AnnouncementBar = () => {
  const { prefix, showDate } = salesPage.announcementBar;
  const formattedDate = new Intl.DateTimeFormat("pt-BR").format(new Date());

  return (
    <div id="secao-0" className="w-full" style={{ scrollMarginTop: "80px" }}>
      <div
        className="w-full px-4 py-3.5 text-center text-sm font-bold tracking-wide sm:text-base"
        style={{
          backgroundColor: "var(--pv-top-bg, #E22400)",
          color: "var(--pv-top-text, #FFFFFF)",
        }}
      >
        <span>{prefix}</span>
        {showDate && (
          <span className="ml-1.5 font-extrabold tabular-nums underline decoration-white/60 underline-offset-4">
            {formattedDate}
          </span>
        )}
      </div>
    </div>
  );
};

export default AnnouncementBar;
