import { createFileRoute, redirect } from "@tanstack/react-router";
import { LearningDashboard } from "@/components/learning-dashboard";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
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
      { title: "MY LITUT — Portal Guru Limit dan Turunan" },
      {
        name: "description",
        content:
          "Portal guru limit dan turunan dengan materi, video, GeoGebra, kehadiran murid, dan kuis.",
      },
      { property: "og:title", content: "MY LITUT — Portal Guru" },
      {
        property: "og:description",
        content: "Materi, kehadiran murid, dan kuis untuk pengajaran limit dan turunan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <LearningDashboard />,
});
