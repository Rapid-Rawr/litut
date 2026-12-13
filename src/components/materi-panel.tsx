import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  ExternalLink,
  FileEdit,
  FolderUp,
  PlayCircle,
  Shapes,
  Sparkles,
} from "lucide-react";
import { ChapterMathMotif } from "@/components/cosmic-decor";
import { MathText } from "@/components/math-text";
import { Button } from "@/components/ui/button";
import {
  CHAPTERS,
  getYoutubeEmbedUrl,
  type LkmResponseMap,
  type SubchapterProgressMap,
} from "@/lib/materi-chapters";

export type MateriViewMode =
  | { type: "list" }
  | { type: "chapter"; chapterId: string }
  | { type: "subchapter"; chapterId: string; subchapterId: string }
  | { type: "lkm"; chapterId: string }
  | { type: "geogebra" };

interface MateriPanelProps {
  mode: MateriViewMode;
  onModeChange: (nextMode: MateriViewMode) => void;
  completedMap: SubchapterProgressMap;
  onCompleteSubchapter: (subchapterId: string) => void;
  lkmResponses: LkmResponseMap;
  onSaveLkmResponse: (lkmId: string, value: string) => void;
}

/**
 * Teacher-focused 4-Bab Materi view with KaTeX math, YouTube videos, draft placeholders, and Canva LKM.
 */
export function MateriPanel({
  mode,
  onModeChange,
  completedMap,
  onCompleteSubchapter,
  lkmResponses,
  onSaveLkmResponse,
}: MateriPanelProps) {
  const activeChapter =
    "chapterId" in mode ? CHAPTERS.find((c) => c.id === mode.chapterId) : undefined;
  const activeSubchapter =
    mode.type === "subchapter" && activeChapter
      ? activeChapter.subchapters.find((s) => s.id === mode.subchapterId)
      : undefined;

  const [lkmDraft, setLkmDraft] = useState("");
  const [lkmSavedNotice, setLkmSavedNotice] = useState("");
  const [showCanvaEmbed, setShowCanvaEmbed] = useState(false);

  useEffect(() => {
    if (mode.type === "lkm" && activeChapter) {
      setLkmDraft(lkmResponses[activeChapter.lkm.id] ?? "");
      setLkmSavedNotice("");
      setShowCanvaEmbed(false);
    }
  }, [mode.type, activeChapter, lkmResponses]);

  if (mode.type === "geogebra") {
    return (
      <section>
        <Button
          type="button"
          variant="ghost"
          className="mb-5"
          onClick={() => onModeChange({ type: "list" })}
        >
          <ChevronLeft />
          Kembali ke Materi
        </Button>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
          Laboratorium matematika
        </p>
        <h2 className="text-2xl font-bold">Eksplorasi GeoGebra</h2>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          Limit, garis sekan, dan garis singgung secara interaktif.
        </p>
        <iframe
          title="Applet GeoGebra Limit dan Turunan"
          src="https://www.geogebra.org/material/iframe/id/rvqe7egg/width/1100/height/620/border/888888/sfsb/true/smb/false/stb/false/stbh/false/ai/false/asb/false/sri/true/rc/false/ld/false/sdz/true/ctl/false"
          className="h-[620px] w-full rounded-xl border bg-card"
          allowFullScreen
        />
        <Button asChild variant="link" className="mt-3">
          <a href="https://www.geogebra.org/m/rvqe7egg" target="_blank" rel="noreferrer">
            Buka di GeoGebra
            <ArrowUpRight />
          </a>
        </Button>
      </section>
    );
  }

  if (mode.type === "lkm" && activeChapter) {
    const { lkm } = activeChapter;
    return (
      <section className="max-w-4xl space-y-6">
        <div>
          <Button
            type="button"
            variant="ghost"
            className="mb-5"
            onClick={() => onModeChange({ type: "chapter", chapterId: activeChapter.id })}
          >
            <ChevronLeft />
            Kembali ke Bab {activeChapter.number}
          </Button>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${activeChapter.badgeClass}`}
            >
              {lkm.title}
            </span>
            <span className="text-xs text-muted-foreground">
              Bab {activeChapter.number}: {activeChapter.title}
            </span>
          </div>

          <h1 className="text-3xl font-bold">{lkm.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{lkm.subtitle}</p>
        </div>

        <div className="rounded-2xl border border-purple-400/35 bg-card/90 p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Tautan Canva LKM
              </p>
              <h2 className="text-lg font-bold">Lembar Kerja Murid Interaktif</h2>
              <p className="max-w-2xl text-sm text-muted-foreground">{lkm.instructions}</p>
              <p className="font-mono text-xs text-purple-200/90 break-all">{lkm.canvaUrl}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button asChild className="bg-nebula text-white shadow-card hover:opacity-95">
                <a href={lkm.submissionUrl} target="_blank" rel="noreferrer">
                  <FolderUp className="size-4" />
                  Pengumpulan LKM
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={lkm.canvaUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" />
                  Canva Link
                </a>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowCanvaEmbed((prev) => !prev)}
              >
                {showCanvaEmbed ? "Sembunyikan Pratinjau" : "Pratinjau Embed"}
              </Button>
            </div>
          </div>

          {showCanvaEmbed && (
            <div className="mt-5 space-y-2 border-t pt-5">
              <iframe
                title={`Pratinjau ${lkm.title} di Canva`}
                src={lkm.canvaUrl}
                className="h-[540px] w-full rounded-xl border bg-background"
                allowFullScreen
              />
              <p className="text-xs text-muted-foreground">
                Jika pratinjau tidak tampil karena pembatasan browser/Canva, klik tombol{" "}
                <b>Buka LKM di Canva</b> di atas untuk membukanya langsung di tab baru.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card/90 p-6 shadow-card">
          <label className="field">
            Catatan Guru / Panduan Pengerjaan ({lkm.title})
            <textarea
              rows={5}
              value={lkmDraft}
              onChange={(e) => {
                setLkmDraft(e.target.value);
                setLkmSavedNotice("");
              }}
              placeholder={`Tambahkan catatan pengajaran atau instruksi tambahan untuk ${lkm.title}…`}
            />
          </label>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              disabled={!lkmDraft.trim()}
              onClick={() => {
                onSaveLkmResponse(lkm.id, lkmDraft.trim());
                setLkmSavedNotice(`Catatan ${lkm.title} tersimpan.`);
              }}
            >
              <Check />
              Simpan Catatan {lkm.title}
            </Button>
            {lkmSavedNotice && (
              <span role="status" className="text-xs font-medium text-emerald-300">
                {lkmSavedNotice}
              </span>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (mode.type === "subchapter" && activeChapter && activeSubchapter) {
    const isCompleted = Boolean(completedMap[activeSubchapter.id]);
    const isDraft = activeSubchapter.status === "draft";

    return (
      <section className="formula-katex max-w-4xl">
        <Button
          type="button"
          variant="ghost"
          className="mb-5"
          onClick={() => onModeChange({ type: "chapter", chapterId: activeChapter.id })}
        >
          <ChevronLeft />
          Kembali ke Bab {activeChapter.number}
        </Button>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${activeChapter.badgeClass}`}
            >
              Bab {activeChapter.number} · Subbab {activeSubchapter.letter.toUpperCase()}
            </span>
            {isDraft && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                <FileEdit className="size-3.5" />
                Materi belum diisi / Draft
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isCompleted
                ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                : "border-border bg-muted/60 text-muted-foreground"
            }`}
          >
            {isCompleted && <CheckCircle2 className="size-3.5 text-emerald-300" />}
            {isCompleted ? "Selesai Dipelajari" : "Belum Selesai"}
          </span>
        </div>

        <h1 className="text-3xl font-bold">{activeSubchapter.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <MathText text={activeSubchapter.summary} />
        </p>

        {isDraft ? (
          <div className="mt-7 rounded-2xl border border-amber-400/35 bg-card/90 p-8 text-center shadow-card">
            <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-200">
              <FileEdit className="size-6" />
            </span>
            <h2 className="text-xl font-bold text-amber-200">Materi belum diisi / Draft</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-muted-foreground">
              Konten materi, contoh soal, dan video pembelajaran untuk subbab{" "}
              <strong className="text-foreground">{activeSubchapter.title}</strong> masih kosong di
              dokumen draf. Guru dapat melengkapi materinya pada berkas data materi nanti.
            </p>
          </div>
        ) : (
          <article className="mt-7 space-y-6">
            {activeSubchapter.sections.map((section, sectionIdx) => (
              <div
                key={sectionIdx}
                className="space-y-4 rounded-xl border bg-card/90 p-6 shadow-card"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold text-purple-200">
                  <BookOpen className="size-5 shrink-0 text-purple-300" />
                  <MathText text={section.heading} />
                </h2>

                {section.paragraphs.map((paragraph, pIdx) => (
                  <div key={pIdx} className="leading-8 text-foreground/95">
                    <MathText text={paragraph} />
                  </div>
                ))}

                {section.bullets.length > 0 && (
                  <ul className="space-y-2.5 border-l-2 border-purple-400/35 pl-4 text-sm leading-7 text-foreground/90">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx}>
                        <MathText text={bullet} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {activeSubchapter.examples.length > 0 && (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                  Contoh Soal &amp; Penyelesaian
                </p>

                {activeSubchapter.examples.map((example, exIdx) => (
                  <div
                    key={exIdx}
                    className="space-y-3 rounded-xl border bg-card/90 p-6 shadow-card"
                  >
                    <h3 className="text-base font-semibold text-purple-200">
                      <MathText text={example.title} />
                    </h3>
                    <div className="rounded-lg border bg-background/60 p-4 text-sm leading-7">
                      <MathText text={example.question} />
                    </div>
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Penyelesaian:
                      </p>
                      <div className="space-y-2 text-sm leading-7 text-foreground/90">
                        {example.steps.map((step, sIdx) => (
                          <div key={sIdx}>
                            <MathText text={step} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Video Pembelajaran
              </p>

              {activeSubchapter.videos.length > 0 ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {activeSubchapter.videos.map((video) => (
                    <div
                      key={video.url}
                      className="flex flex-col overflow-hidden rounded-xl border bg-card/90 shadow-card"
                    >
                      <div className="aspect-video w-full bg-black/40">
                        <iframe
                          title={video.title}
                          className="h-full w-full"
                          src={getYoutubeEmbedUrl(video)}
                          allowFullScreen
                        />
                      </div>
                      <div className="flex flex-1 items-center justify-between gap-3 p-4">
                        <div className="flex items-center gap-2.5">
                          <PlayCircle className="size-5 shrink-0 text-purple-300" />
                          <p className="text-sm font-semibold">{video.title}</p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <a href={video.url} target="_blank" rel="noreferrer">
                            YouTube
                            <ArrowUpRight className="size-3.5" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed bg-card/60 px-5 py-4 text-xs text-muted-foreground">
                  Video pembelajaran untuk subbab ini belum ditautkan pada dokumen draf.
                </div>
              )}
            </div>
          </article>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card/90 p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span
              className={`flex size-10 items-center justify-center rounded-full border ${
                isCompleted
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                  : "border-border bg-muted text-muted-foreground"
              }`}
            >
              <CheckCircle2 className="size-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Status subbab ini</p>
              <p
                className={`text-sm font-semibold ${
                  isCompleted ? "text-emerald-300" : "text-foreground"
                }`}
              >
                {isCompleted ? "Selesai Dipelajari" : "Belum Selesai"}
              </p>
            </div>
          </div>

          {isCompleted ? (
            <Button
              type="button"
              disabled
              className="border border-emerald-400/40 bg-emerald-600/80 text-white opacity-100"
            >
              <Check className="size-4" />
              Selesai Dipelajari
            </Button>
          ) : (
            <Button type="button" onClick={() => onCompleteSubchapter(activeSubchapter.id)}>
              <Check className="size-4" />
              Selesai
            </Button>
          )}
        </div>
      </section>
    );
  }

  if (mode.type === "chapter" && activeChapter) {
    const doneInChapter = activeChapter.subchapters.filter((s) => completedMap[s.id]).length;

    return (
      <section className="space-y-8">
        <div>
          <Button
            type="button"
            variant="ghost"
            className="mb-5"
            onClick={() => onModeChange({ type: "list" })}
          >
            <ChevronLeft />
            Kembali ke Daftar Bab
          </Button>

          <div
            className={`rounded-2xl border bg-gradient-to-br p-6 shadow-card ${activeChapter.accentClass} bg-card/90`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${activeChapter.badgeClass}`}
              >
                Bab {activeChapter.number}
              </span>
              <span className="text-xs text-purple-200/90">
                {doneInChapter} dari {activeChapter.subchapters.length} subbab selesai dipelajari
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-3xl">
                <h1 className="text-3xl font-bold">{activeChapter.title}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{activeChapter.description}</p>
              </div>
              <ChapterMathMotif chapterNumber={activeChapter.number} />
            </div>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-lg font-bold">Daftar Subbab</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {activeChapter.subchapters.map((sub) => {
              const isDone = Boolean(completedMap[sub.id]);
              const isDraft = sub.status === "draft";

              return (
                <div
                  key={sub.id}
                  onClick={() =>
                    onModeChange({
                      type: "subchapter",
                      chapterId: activeChapter.id,
                      subchapterId: sub.id,
                    })
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onModeChange({
                        type: "subchapter",
                        chapterId: activeChapter.id,
                        subchapterId: sub.id,
                      });
                    }
                  }}
                  className="flex cursor-pointer flex-col rounded-xl border bg-card/90 p-5 shadow-card transition hover:border-purple-400/60 hover:bg-card"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted font-display text-sm font-bold text-purple-200">
                      {activeChapter.number}
                      {sub.letter}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isDraft && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                          <FileEdit className="size-3" />
                          Materi belum diisi / Draft
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          isDone
                            ? "border-emerald-400/35 bg-emerald-500/20 text-emerald-300"
                            : "border-border bg-muted/60 text-muted-foreground"
                        }`}
                      >
                        {isDone && <CheckCircle2 className="size-3" />}
                        {isDone ? "Selesai Dipelajari" : "Belum Selesai"}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-semibold">{sub.title}</h3>
                  <p className="mt-2 mb-5 text-xs leading-relaxed text-muted-foreground">
                    <MathText text={sub.summary} />
                  </p>

                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-auto justify-between px-0 text-purple-300 hover:text-purple-200"
                    onClick={(e) => {
                      e.stopPropagation();
                      onModeChange({
                        type: "subchapter",
                        chapterId: activeChapter.id,
                        subchapterId: sub.id,
                      });
                    }}
                  >
                    Buka subbab
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-purple-400/35 bg-card/90 p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-nebula text-white shadow-card">
                <ClipboardList className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                  {activeChapter.lkm.title}
                </p>
                <h2 className="mt-1 text-lg font-bold">{activeChapter.lkm.subtitle}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {activeChapter.lkm.instructions}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={activeChapter.lkm.submissionUrl} target="_blank" rel="noreferrer">
                  <FolderUp className="size-4" />
                  Pengumpulan LKM
                  <ArrowUpRight className="size-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={activeChapter.lkm.canvaUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" />
                  Canva Link
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
          Kurikulum turunan fungsi
        </p>
        <h1 className="text-3xl font-bold">Materi Pembelajaran</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pilih salah satu dari 4 bab berikut untuk mempelajari subbab materi, contoh soal, video
          pembelajaran, dan tautan LKM Canva.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {CHAPTERS.map((chapter) => {
          const doneCount = chapter.subchapters.filter((s) => completedMap[s.id]).length;
          const draftCount = chapter.subchapters.filter((s) => s.status === "draft").length;

          return (
            <div
              key={chapter.id}
              className={`flex flex-col rounded-2xl border bg-gradient-to-br ${chapter.accentClass} bg-card/90 p-6 shadow-card transition hover:border-purple-400/60`}
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${chapter.badgeClass}`}
                >
                  <Sparkles className="size-3.5" />
                  Bab {chapter.number}
                </span>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {draftCount > 0 && (
                    <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200">
                      {draftCount} draft
                    </span>
                  )}
                  <span>
                    {chapter.subchapters.length} subbab · {doneCount}/{chapter.subchapters.length}{" "}
                    selesai
                  </span>
                </div>
              </div>

              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold">{chapter.title}</h2>
                <ChapterMathMotif chapterNumber={chapter.number} />
              </div>
              <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
                {chapter.description}
              </p>

              <div className="mt-auto flex items-center justify-between border-t pt-4">
                <span className="text-xs font-medium text-purple-200/80">
                  Termasuk {chapter.lkm.title} (Canva)
                </span>
                <Button
                  type="button"
                  onClick={() => onModeChange({ type: "chapter", chapterId: chapter.id })}
                >
                  Pelajari
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-purple-400/30 bg-card/90 p-5 shadow-card">
        <div className="flex items-center gap-4">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/20 text-purple-300">
            <Shapes className="size-5" />
          </span>
          <div>
            <h3 className="text-base font-semibold">Laboratorium Interaktif GeoGebra</h3>
            <p className="text-xs text-muted-foreground">
              Visualisasikan limit, garis sekan, dan garis singgung kurva secara langsung.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={() => onModeChange({ type: "geogebra" })}>
          Buka applet
          <ArrowUpRight className="size-4" />
        </Button>
      </div>
    </section>
  );
}
