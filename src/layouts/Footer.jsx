function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full mt-auto pt-4 pb-2 border-t border-slate-200">
      <div className="flex flex-row sm:flex-row items-center justify-between gap-4 text-[13px] font-medium text-slate-500">
        <div>
          {year} © Parivartan Software & Multimedia Pvt. Ltd. All rights reserved.
        </div>
        <div>
          Parivartan CRM · Version 1.0.0
        </div>
      </div>
    </footer>
  );
}

export default Footer;
