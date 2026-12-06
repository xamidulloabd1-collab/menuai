import { BrandKitManager } from "@/components/brand-kit/BrandKitManager";
import { Sidebar } from "@/components/Sidebar";

export default function BrandKitPage() {
  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Sidebar />
      <BrandKitManager />
    </div>
  );
}
