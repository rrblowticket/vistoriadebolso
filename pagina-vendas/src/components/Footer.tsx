import salesPage from "@/config/sales-page.json";

const Footer = () => {
  const { footer } = salesPage;

  return (
    <footer
      className="space-y-4 px-4 pb-28 pt-12 text-center text-sm sm:pb-28 sm:text-base"
      style={{
        backgroundColor: "var(--pv-footer-bg, #152126)",
        color: "var(--pv-footer-text, #FFFFFF)",
      }}
    >
      <p className="text-base font-semibold sm:text-lg">{footer.copyright}</p>
      <p className="mx-auto max-w-3xl leading-relaxed opacity-85">{footer.disclaimer}</p>
    </footer>
  );
};

export default Footer;
