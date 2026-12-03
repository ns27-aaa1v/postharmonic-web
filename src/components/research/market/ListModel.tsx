import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { price } from "@/components/research/market/parts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/research/api";
import type { Project } from "@/lib/research/types";

const FIELD = "space-y-1.5 text-[12.5px] font-medium";

export function ListModelButton({ project }: { project: Project }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const experiments = project.findings?.experiments ?? project.run?.experiments ?? [];
  const [experiment, setExperiment] = useState(experiments[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [euros, setEuros] = useState("5.00");

  const listings = useQuery({
    queryKey: ["listings", project.id],
    queryFn: () => api.listings(project.id),
    enabled: project.status === "done",
  });
  const create = useMutation({
    mutationFn: () =>
      api.createListing(project.id, {
        experiment_id: experiment,
        title: title.trim(),
        summary: summary.trim(),
        price_cents: Math.round(Number(euros) * 100),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["listings", project.id] });
      qc.invalidateQueries({ queryKey: ["market"] });
      setOpen(false);
      setTitle("");
      setSummary("");
    },
  });

  if (project.status !== "done") return null;

  const cents = Math.round(Number(euros) * 100);
  const valid = experiment && title.trim().length >= 3 && Number.isFinite(cents) && cents >= 100;

  return (
    <div className="space-y-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" />}>List a model for sale</DialogTrigger>
        <DialogContent className="ph-mono dark">
          <DialogHeader>
            <DialogTitle>List a trained model</DialogTitle>
            <DialogDescription>
              Buyers pay through CREEM and download the model this experiment saved.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) create.mutate();
            }}
          >
            <label className={FIELD}>
              Experiment
              <select
                value={experiment}
                onChange={(e) => setExperiment(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2 font-normal text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {experiments.map((x) => (
                  <option key={x.id} value={x.id} className="bg-popover">
                    {x.id}
                  </option>
                ))}
              </select>
            </label>
            <label className={FIELD} htmlFor="list-title">
              Title
              <Input
                id="list-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="LoRA r=16 news classifier"
              />
            </label>
            <label className={FIELD} htmlFor="list-summary">
              Summary
              <Textarea
                id="list-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
                placeholder="What it does and what it was trained on"
              />
            </label>
            <label className={FIELD} htmlFor="list-price">
              Price in euros
              <Input
                id="list-price"
                type="number"
                min={1}
                step="0.5"
                value={euros}
                onChange={(e) => setEuros(e.target.value)}
              />
            </label>
            {create.isError && (
              <p role="alert" className="text-[12.5px] text-red">
                {create.error.message}
              </p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={!valid || create.isPending}>
                {create.isPending && <Spinner />} List for{" "}
                {valid ? `€${(cents / 100).toFixed(2)}` : "sale"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {listings.data && listings.data.length > 0 && (
        <ul className="space-y-1 text-[13px]">
          {listings.data.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3">
              <Link
                to="/market/$id"
                params={{ id: l.id }}
                className="truncate text-brand-ink underline"
              >
                {l.title}
              </Link>
              <span className="shrink-0 font-mono text-ink-3">
                {l.experiment_id} · {price(l)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
