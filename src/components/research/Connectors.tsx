import { CheckIcon, DatabaseIcon, FileTextIcon, GitBranchIcon, HardDriveIcon, MailIcon, PaperclipIcon, PlusIcon, UploadIcon, XIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** Where a project can draw extra context from. None of these have an API endpoint yet:
 *  files stay in the browser, and connecting is simulated only in the demo. */
const SOURCES: { id: string; name: string; what: string; icon: ReactNode }[] = [
  { id: "drive", name: "Google Drive", what: "Papers, notes and results you keep in Drive", icon: <HardDriveIcon /> },
  { id: "gmail", name: "Gmail", what: "Threads with reviewers and collaborators", icon: <MailIcon /> },
  { id: "notion", name: "Notion", what: "Lab notebooks and experiment logs", icon: <FileTextIcon /> },
  { id: "github", name: "GitHub", what: "Your training code and configs", icon: <GitBranchIcon /> },
  { id: "hf", name: "Hugging Face", what: "Your private datasets and models", icon: <DatabaseIcon /> },
];

export type Attachment = { name: string; size: number };

export function Connectors({ demo, files, onFiles }: { demo?: boolean; files: Attachment[]; onFiles: (f: Attachment[]) => void }) {
  const [connected, setConnected] = useState<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);

  const connect = (id: string, name: string) => {
    if (!demo) {
      toast("Connectors are not live yet", { description: `${name} needs an OAuth app and an API endpoint. Try it in the demo.` });
      return;
    }
    setConnected((s) => new Set(s).add(id));
    toast.success(`${name} connected`, { description: "Demo only: nothing was read." });
  };

  return (
    <Dialog>
      <DialogTrigger render={<Button type="button" variant="ghost" size="icon-lg" className="ph-attach" aria-label="Add context" />}>
        <PlusIcon />
      </DialogTrigger>
      <DialogContent className="ph-connectors">
        <DialogHeader>
          <DialogTitle>Add context to this question</DialogTitle>
          <DialogDescription>Give the agent your own files and sources alongside what it finds on the web.</DialogDescription>
        </DialogHeader>

        <button type="button" className="ph-drop" onClick={() => input.current?.click()}>
          <UploadIcon />
          <span><b>Upload files</b>PDFs, CSVs, notebooks, configs</span>
        </button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const picked = [...(e.target.files ?? [])].map((f) => ({ name: f.name, size: f.size }));
            onFiles([...files, ...picked]);
            e.target.value = "";
          }}
        />

        <ul className="ph-sources">
          {SOURCES.map((s) => {
            const on = connected.has(s.id);
            return (
              <li key={s.id}>
                <span className="ph-src-icon">{s.icon}</span>
                <span className="ph-src-text"><b>{s.name}</b>{s.what}</span>
                <Button variant={on ? "secondary" : "outline"} size="sm" onClick={() => connect(s.id, s.name)} disabled={on}>
                  {on ? <><CheckIcon /> Connected</> : "Connect"}
                </Button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function AttachmentChips({ files, onRemove }: { files: Attachment[]; onRemove: (i: number) => void }) {
  if (!files.length) return null;
  return (
    <ul className="ph-attachments">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`}>
          <PaperclipIcon />
          <span>{f.name}</span>
          <small>{f.size > 1e6 ? `${(f.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1e3))} KB`}</small>
          <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onRemove(i)}><XIcon /></button>
        </li>
      ))}
    </ul>
  );
}
