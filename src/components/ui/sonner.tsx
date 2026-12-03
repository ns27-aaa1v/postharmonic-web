import { Toaster as Sonner, type ToasterProps } from "sonner"
import { useAppearance } from "@/lib/appearance"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  // Local patch: the theme comes from the app's appearance store, not next-themes.
  const { theme } = useAppearance()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        // Local patch: each icon takes its status colour.
        success: (
          <CircleCheckIcon className="size-4 text-green" />
        ),
        info: (
          <InfoIcon className="size-4 text-brand-ink" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-orange" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-red" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
