import { createFileRoute, redirect } from "@tanstack/react-router";
import { LearningDashboard } from "@/components/learning-dashboard";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/siswa")({
  ssr: false,
  beforeLoad: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw redirect({ to: "/login", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Beranda Siswa — MY LITUT" },
      {
        name: "description",
        content: "Materi, video, GeoGebra, dan kuis limit dan turunan untuk siswa.",
      },
      { property: "og:title", content: "Beranda Siswa MY LITUT" },
      { property: "og:description", content: "Dashboard belajar limit dan turunan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <LearningDashboard viewAs="siswa" />,
});
