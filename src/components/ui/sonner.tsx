import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useApp } from "@/providers/AppProviders"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useApp()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      position="top-center"
      offset={{ top: 72 }}
      mobileOffset={{ top: 68, left: 16, right: 16 }}
      richColors
      toastOptions={{ classNames: { toast: "!rounded-2xl !shadow-xl !font-sans !text-sm !font-medium" } }}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          "--width": "min(92vw, 24rem)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
