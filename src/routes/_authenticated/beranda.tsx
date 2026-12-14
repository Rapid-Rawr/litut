import { createFileRoute, redirect } from "@tanstack/react-router";
import { LearningDashboard } from "@/components/learning-dashboard";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/beranda")({
  beforeLoad: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw redirect({ to: "/login", replace: true });

    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (role?.role === "siswa") throw redirect({ to: "/siswa", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Beranda Guru — MY LITUT" },
      {
        name: "description",
        content: "Materi ajar, kehadiran murid, jadwal kuis, dan rekap kelas kalkulus.",
      },
      { property: "og:title", content: "Beranda Guru MY LITUT" },
      { property: "og:description", content: "Dashboard pengajaran limit dan turunan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <LearningDashboard />,
});
