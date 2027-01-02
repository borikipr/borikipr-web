import CopyrightYear from "@/components/CopyrightYear";
import { copyrightYear } from "@/lib/copyright-year";

export default function AdminFooter() {
  return (
    <footer className="border-t border-[#d9d9d9] bg-white/70 px-4 py-4 text-center text-xs text-[#6b7280] md:px-6">
      <p>
        Borikí Admin · Uso interno · © <CopyrightYear initial={copyrightYear()} /> Erickson Real Estate
      </p>
    </footer>
  );
}
