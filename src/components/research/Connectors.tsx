import {
  CheckIcon,
  DatabaseIcon,
  FileTextIcon,
  GitBranchIcon,
  HardDriveIcon,
  MailIcon,
  PaperclipIcon,
  PlusIcon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { type ReactElement, type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { driveConfigured, pickDriveFiles } from "@/lib/google-drive";

/** Where a project can draw extra context from. None of these have an API endpoint yet:
 *  files stay in the browser, and connecting is simulated only in the demo. */
const SOURCES: { id: string; name: string; what: string; icon: ReactNode }[] = [
  {
    id: "drive",
    name: "Google Drive",
    what: "Papers, notes and results you keep in Drive",
    icon: <HardDriveIcon />,
  },
  {
    id: "gmail",
    name: "Gmail",
    what: "Threads with reviewers and collaborators",
    icon: <MailIcon />,
  },
  {
    id: "notion",
    name: "Notion",
    what: "Lab notebooks and experiment logs",
    icon: <FileTextIcon />,
  },
  { id: "github", name: "GitHub", what: "Your training code and configs", icon: <GitBranchIcon /> },
  {
    id: "hf",
    name: "Hugging Face",
    what: "Your private datasets and models",
    icon: <DatabaseIcon />,
  },
];

export type Attachment = { name: string; size: number };

export function Connectors({
  demo,
  files,
  onFiles,
  trigger,
}: {
  demo?: boolean;
  files: Attachment[];
  onFiles: (f: Attachment[]) => void;
  /** Another opener than the composer's plus button, e.g. the Connectors item in the rail. */
  trigger?: { render: ReactElement; children: ReactNode };
}) {
  const [connected, setConnected] = useState<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);

  const connect = async (id: string, name: string) => {
    if (id === "drive" && driveConfigured) {
      try {
        const picked = await pickDriveFiles();
        if (picked.length) {
          onFiles([...files, ...picked]);
          setConnected((s) => new Set(s).add(id));
          toast.success(
            `Added ${picked.length} ${picked.length === 1 ? "file" : "files"} from Google Drive`,
          );
        }
      } catch (error) {
        toast.error("Google Drive did not open", { description: String(error) });
      }
      return;
    }
    if (!demo) {
      toast("Connectors are not live yet", {
        description: `${name} needs an OAuth app and an API endpoint. Try it in the demo.`,
      });
      return;
    }
    setConnected((s) => new Set(s).add(id));
    toast.success(`${name} connected`, { description: "Demo only: nothing was read." });
  };

  return (
    <Dialog>
      <DialogTrigger
        render={
          trigger?.render ?? (
            <Button type="button" variant="ghost" size="icon" aria-label="Add context" />
          )
        }
      >
        {trigger ? trigger.children : <PlusIcon />}
      </DialogTrigger>
      <DialogContent className="ph-mono dark sm:max-w-lg! [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle>Add context to this question</DialogTitle>
          <DialogDescription>
            Give the agent your own files and sources alongside what it finds on the web.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-lg border border-dashed border-border p-4 text-left text-sm transition-colors hover:bg-muted"
          onClick={() => input.current?.click()}
        >
          <UploadIcon className="size-4 text-muted-foreground" />
          <span className="flex flex-col">
            <span className="font-medium">Upload files</span>
            <span className="text-muted-foreground">PDFs, CSVs, notebooks, configs</span>
          </span>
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

        <ul className="divide-y divide-border rounded-lg border border-border">
          {SOURCES.map((s) => {
            const on = connected.has(s.id);
            return (
              <li key={s.id} className="flex items-center gap-3 p-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border text-muted-foreground [&_svg]:size-4">
                  {s.icon}
                </span>
                <span className="flex min-w-0 flex-1 flex-col text-sm">
                  <span className="font-medium">{s.name}</span>
                  <span className="truncate text-muted-foreground">{s.what}</span>
                </span>
                <Button
                  variant={on ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => connect(s.id, s.name)}
                  disabled={on}
                >
                  {on ? (
                    <>
                      <CheckIcon /> Connected
                    </>
                  ) : (
                    "Connect"
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function AttachmentChips({
  files,
  onRemove,
}: {
  files: Attachment[];
  onRemove: (i: number) => void;
}) {
  if (!files.length) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-1.5">
      {files.map((f, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: two uploads may share a name; the list never reorders
          key={`${f.name}-${i}`}
          className="flex items-center gap-1.5 rounded-md border border-border py-1 pr-1 pl-2 text-xs"
        >
          <PaperclipIcon className="size-3 text-muted-foreground" />
          <span className="max-w-40 truncate">{f.name}</span>
          <small className="font-mono text-muted-foreground">
            {f.size > 1e6
              ? `${(f.size / 1e6).toFixed(1)} MB`
              : `${Math.max(1, Math.round(f.size / 1e3))} KB`}
          </small>
          <button
            type="button"
            className="grid size-5 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={`Remove ${f.name}`}
            onClick={() => onRemove(i)}
          >
            <XIcon className="size-3" />
          </button>
        </li>
      ))}
    </ul>
  );
}
