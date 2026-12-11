import NavBar from "@/components/NavBar";
import TopProgressBar from "@/components/TopProgressBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-gray-50">
      <TopProgressBar />
      <NavBar />
      <main className="max-w-2xl mx-auto p-4 sm:p-5 pb-24 sm:pb-8">{children}</main>
    </div>
  );
}
