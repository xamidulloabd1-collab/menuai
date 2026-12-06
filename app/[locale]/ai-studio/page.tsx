import { AiStudio } from "@/components/ai-studio/AiStudio";
import { Sidebar } from "@/components/Sidebar";

export default function AiStudioPage() {
  return (
    <div className="min-h-screen bg-zinc-50 md:flex">
      <Sidebar />
      <AiStudio />
    </div>
  );
}
