"use client";

import { useEffect, useRef, useState } from "react";
import type { StoredProject } from "@/lib/projectStore";
import { pickNativeMedia } from "@/lib/nativeMediaPicker";

type HomeScreenProps = {
  projects: StoredProject[];
  theme: "light" | "system";
  exportPreference: "mp4" | "webm";
  onThemeChange: (value: "light" | "system") => void;
  onExportPreferenceChange: (value: "mp4" | "webm") => void;
  onNewProjects: (files: File[]) => void;
  onOpenProject: (project: StoredProject) => void;
  onRenameProject: (project: StoredProject) => void;
  onDeleteProject: (project: StoredProject) => void;
  onClearProjects: () => void;
};

type IconName = "search" | "help" | "settings" | "plus" | "image" | "scissors" | "home" | "grid" | "user" | "edit" | "more";

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.7 9a2.4 2.4 0 1 1 4.5 1.1c-.9 1.3-2.2 1.5-2.2 3" /><path d="M12 16.8h.01" /></>,
    settings: <><path d="m9.7 3.2.6-1.2h3.4l.6 1.2 1.7.9 1.3-.3 1.7 2.9-.9 1.1.1 2 1 .9v3.3l-1.3.5-1 1.7.3 1.3-2.9 1.7-1.1-.9-2 .1-.9 1H8l-.5-1.3-1.7-1-1.3.3-1.7-2.9.9-1.1-.1-2-1-.9V8.9l1.3-.5 1-1.7-.3-1.3 2.9-1.7 1.1.9 2-.1Z" /><circle cx="12" cy="11.9" r="3" /></>,
    plus: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 17 5-5 3 3 2-2 6 5" /></>,
    scissors: <><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="m8 7.5 12 9M8 16.5 20 7" /></>,
    home: <><path d="m3 10 9-7 9 7v9H3z" /><path d="M9 19v-5h6v5" /></>,
    grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20c.8-3.4 3.3-5.2 7.5-5.2s6.7 1.8 7.5 5.2" /></>,
    edit: <><path d="m4 19 3.4-.7L18.8 6.9a2 2 0 0 0-2.8-2.8L4.6 15.5z" /><path d="m14.5 5.3 2.2 2.2M4 19l.7-3.5" /></>,
    more: <><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></>,
  };
  return <svg className="sc-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function HomeScreen({ projects, theme, exportPreference, onThemeChange, onExportPreferenceChange, onNewProjects, onOpenProject, onRenameProject, onDeleteProject, onClearProjects }: HomeScreenProps) {
  const [section, setSection] = useState<"home" | "projects" | "settings">("home");
  const [query, setQuery] = useState("");
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [pickerMode, setPickerMode] = useState<"video" | "photo">("video");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls: Record<string, string> = {};
    projects.forEach((project) => { urls[project.id] = URL.createObjectURL(project.mediaBlob); });
    setThumbs(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [projects]);

  const visibleProjects = projects.filter((project) => project.name.toLowerCase().includes(query.toLowerCase())).slice(0, section === "projects" ? projects.length : 6);
  const storageBytes = projects.reduce((sum, project) => sum + project.mediaBlob.size + (project.audioBlob?.size ?? 0), 0);
  const chooseMedia = async (kind: "video" | "photo") => {
    setPickerMode(kind);
    try {
      const nativeFiles = await pickNativeMedia(kind);
      if (nativeFiles) {
        onNewProjects(nativeFiles);
        return;
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not open the media picker.");
      return;
    }
    inputRef.current?.click();
  };
  const dateLabel = (value: number) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <main className="sc-home">
      <header className="sc-home-header">
        <button className="sc-home-brand" onClick={() => setSection("home")} aria-label="SCANTY CUT home"><span className="sc-brand-mark"><Icon name="scissors" size={21} /></span><strong>SCANTY CUT</strong><span className="sc-brand-caret">⌄</span></button>
        <div className="sc-home-header-actions">
          <button onClick={() => { setSection("projects"); setTimeout(() => document.querySelector<HTMLInputElement>(".sc-project-search")?.focus(), 0); }} aria-label="Search projects"><Icon name="search" /></button>
          <button onClick={() => setSection("settings")} aria-label="Open settings"><Icon name="settings" /></button>
        </div>
      </header>

      {section === "settings" ? (
        <section className="sc-settings-card">
          <button className="sc-page-back" onClick={() => setSection("home")}>‹ <span>Home</span></button>
          <div className="sc-settings-title"><span className="sc-home-eyebrow">SCANTY CUT</span><h1>Settings</h1></div>
          <label>Theme<select value={theme} onChange={(event) => onThemeChange(event.target.value as "light" | "system")}><option value="light">Light</option><option value="system">Use system preference</option></select></label>
          <label>Export format<select value={exportPreference} onChange={(event) => onExportPreferenceChange(event.target.value as "mp4" | "webm")}><option value="mp4">MP4</option><option value="webm">WebM</option></select></label>
          <div className="sc-storage-meter"><div><strong>Storage used</strong><span>{(storageBytes / 1024 / 1024).toFixed(1)} MB</span></div><div className="sc-storage-bar"><span style={{ width: `${Math.min(100, storageBytes / (10 * 1024 * 1024) * 100)}%` }} /></div><small>Projects stay on this device using IndexedDB.</small></div>
          <button className="sc-danger-button" onClick={onClearProjects}>Clear all project data</button>
        </section>
      ) : (
        <>
          <section className="sc-create-grid">
            <button className="sc-create-tile" onClick={() => void chooseMedia("video")}><span className="sc-create-icon"><Icon name="plus" size={25} /></span><strong>New video</strong></button>
            <button className="sc-create-tile" onClick={() => void chooseMedia("photo")}><span className="sc-create-icon"><Icon name="image" size={25} /></span><strong>Edit photo</strong></button>
            <input ref={inputRef} className="sc-hidden-input" type="file" accept={pickerMode === "video" ? "video/*" : "image/*"} multiple onChange={(event) => { const files = Array.from(event.target.files ?? []); if (files.length) onNewProjects(files); event.target.value = ""; }} />
          </section>

          <div className="sc-quick-actions" aria-label="Project actions">
            <button onClick={() => void chooseMedia("video")}><Icon name="scissors" size={24} /><span>New edit</span></button>
            <button onClick={() => setSection("projects")}><Icon name="grid" size={24} /><span>All projects</span></button>
            <button onClick={() => setSection("settings")}><Icon name="settings" size={24} /><span>Preferences</span></button>
            <button onClick={() => setSection("projects")}><Icon name="more" size={24} /><span>More</span></button>
          </div>

          <section className="sc-projects-section">
            <div className="sc-projects-heading"><h2>{section === "projects" ? "All projects" : "Projects"}</h2><button className="sc-project-manage" onClick={() => setSection(section === "projects" ? "home" : "projects")} aria-label={section === "projects" ? "Show recent projects" : "Manage projects"}><Icon name="edit" size={23} /></button></div>
            {section === "projects" && <label className="sc-project-search"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" /></label>}
            {visibleProjects.length === 0 ? <div className="sc-empty-projects"><Icon name="scissors" size={52} /><p>Your projects will appear here.<br /><span>Start creating now.</span></p></div> : <div className="sc-project-grid">{visibleProjects.map((project) => <article className="sc-project-card" key={project.id}><button className="sc-project-open" onClick={() => onOpenProject(project)}><div className="sc-project-thumb">{project.mediaType === "image" ? <img src={thumbs[project.id]} alt="" /> : <video src={thumbs[project.id]} muted playsInline preload="metadata" />}<span className="sc-project-type">{project.mediaType === "video" ? "DRAFT" : "PHOTO"}</span></div><strong>{project.name}</strong><small>{dateLabel(project.updatedAt)}</small></button><div className="sc-project-actions"><button onClick={() => onRenameProject(project)}>Rename</button><button onClick={() => onDeleteProject(project)}>Delete</button></div></article>)}</div>}
          </section>
        </>
      )}

      <nav className="sc-home-nav" aria-label="Primary navigation">
        <button className={section === "home" ? "active" : ""} onClick={() => setSection("home")}><Icon name="home" size={23} /><span>Home</span></button>
        <button className={section === "projects" ? "active" : ""} onClick={() => setSection("projects")}><Icon name="grid" size={22} /><span>Projects</span></button>
        <button className="sc-nav-create" onClick={() => void chooseMedia("video")} aria-label="Create new video"><Icon name="plus" size={24} /></button>
        <button className={section === "settings" ? "active" : ""} onClick={() => setSection("settings")}><Icon name="user" size={23} /><span>Me</span></button>
      </nav>
    </main>
  );
}
