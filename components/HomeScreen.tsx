"use client";

import { useEffect, useRef, useState } from "react";
import type { StoredProject } from "@/lib/projectStore";

type HomeScreenProps = {
  projects: StoredProject[];
  theme: "light" | "system";
  exportPreference: "mp4" | "webm";
  onThemeChange: (value: "light" | "system") => void;
  onExportPreferenceChange: (value: "mp4" | "webm") => void;
  onNewProject: (file: File) => void;
  onOpenProject: (project: StoredProject) => void;
  onRenameProject: (project: StoredProject) => void;
  onDeleteProject: (project: StoredProject) => void;
  onClearProjects: () => void;
};

export default function HomeScreen({
  projects,
  theme,
  exportPreference,
  onThemeChange,
  onExportPreferenceChange,
  onNewProject,
  onOpenProject,
  onRenameProject,
  onDeleteProject,
  onClearProjects,
}: HomeScreenProps) {
  const [section, setSection] = useState<"home" | "projects" | "settings">("home");
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls: Record<string, string> = {};
    projects.forEach((project) => { urls[project.id] = URL.createObjectURL(project.mediaBlob); });
    setThumbs(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [projects]);

  const visibleProjects = section === "home" ? projects.slice(0, 6) : projects;
  const storageBytes = projects.reduce((sum, project) => sum + project.mediaBlob.size + (project.audioBlob?.size ?? 0), 0);

  return (
    <main className="sc-home">
      <header className="sc-home-header">
        <div><span className="sc-home-kicker">LOCAL VIDEO STUDIO</span><h1>SCANTY CUT</h1></div>
        <button className="sc-home-avatar" onClick={() => setSection("settings")} aria-label="Open settings">⚙</button>
      </header>

      {section === "settings" ? (
        <section className="sc-settings-card">
          <span className="sc-home-eyebrow">PREFERENCES</span><h2>Settings</h2>
          <label>Theme<select value={theme} onChange={(event) => onThemeChange(event.target.value as "light" | "system")}><option value="light">Light</option><option value="system">Use system preference</option></select></label>
          <label>Export format<select value={exportPreference} onChange={(event) => onExportPreferenceChange(event.target.value as "mp4" | "webm")}><option value="mp4">MP4</option><option value="webm">WebM</option></select></label>
          <div className="sc-storage-meter"><div><strong>Storage used</strong><span>{(storageBytes / 1024 / 1024).toFixed(1)} MB</span></div><div className="sc-storage-bar"><span style={{ width: `${Math.min(100, storageBytes / (10 * 1024 * 1024) * 100)}%` }} /></div><small>Projects stay on this device using IndexedDB.</small></div>
          <button className="sc-danger-button" onClick={onClearProjects}>Clear all project data</button>
        </section>
      ) : (
        <>
          <section className="sc-home-hero">
            <div><span className="sc-home-eyebrow">MAKE EVERY FRAME COUNT</span><h2>Turn moments into something memorable.</h2><p>Edit locally, keep drafts private, and pick up exactly where you left off.</p></div>
            <button className="sc-new-project" onClick={() => inputRef.current?.click()}><span>＋</span> New project</button>
            <input ref={inputRef} className="sc-hidden-input" type="file" accept="video/*,image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) onNewProject(file); event.target.value = ""; }} />
          </section>
          <section className="sc-home-section">
            <div className="sc-home-section-heading"><div><span className="sc-home-eyebrow">YOUR WORKSPACE</span><h3>{section === "projects" ? "All projects" : "Recent projects"}</h3></div><button onClick={() => setSection(section === "projects" ? "home" : "projects")}>{section === "projects" ? "Home" : "See all"}</button></div>
            {visibleProjects.length === 0 ? <div className="sc-empty-projects"><strong>Your next edit starts here.</strong><span>New projects are saved on this device automatically.</span></div> : <div className="sc-project-grid">{visibleProjects.map((project) => <article className="sc-project-card" key={project.id}><button className="sc-project-open" onClick={() => onOpenProject(project)}><div className="sc-project-thumb">{project.mediaType === "image" ? <img src={thumbs[project.id]} alt="" /> : <video src={thumbs[project.id]} muted playsInline />}<span>{project.mediaType === "image" ? "IMAGE" : "DRAFT"}</span></div><strong>{project.name}</strong><small>{new Date(project.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</small></button><div className="sc-project-actions"><button onClick={() => onRenameProject(project)}>Rename</button><button onClick={() => onDeleteProject(project)}>Delete</button></div></article>)}</div>}
          </section>
        </>
      )}
      <nav className="sc-home-nav"><button className={section === "home" ? "active" : ""} onClick={() => setSection("home")}><span>⌂</span>Home</button><button className={section === "projects" ? "active" : ""} onClick={() => setSection("projects")}><span>▦</span>Projects</button><button className={section === "settings" ? "active" : ""} onClick={() => setSection("settings")}><span>⚙</span>Settings</button></nav>
    </main>
  );
}
