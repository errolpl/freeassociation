import { MainNav } from "@/components/shell/MainNav";
import { SiteHeader } from "@/components/shell/SiteHeader";

/** Shell for Home, History and Stats: logo + History/Stats nav. */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-col gap-10">
      <SiteHeader>
        <MainNav />
      </SiteHeader>
      {children}
    </div>
  );
}
