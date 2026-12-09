import { toastStyles } from "@/lib/toastStyles";
import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { X } from "lucide-react";
import MarkdownPreview from "@uiw/react-markdown-preview";
import toast from "react-hot-toast";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function UpdatesAndNews() {
  const [source, setSource] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen && !source) fetchData();
  }, [isOpen, source]);

  const fetchData = async () => {
    try {
      const data = await fetch(
        "https://raw.githubusercontent.com/enz0rd/quickurl/refs/heads/master/changelog.md"
      );
      if (!data.ok) throw new Error("Failed to fetch data");

      setSource(await data.text());
    } catch (error) {
      toast.error(
        "An error occurred while trying to get updates. Please try again later.",
        {
          duration: 5000,
          position: "bottom-center",
          style: toastStyles.error,
        }
      );
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <span role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} className="flex cursor-pointer items-center gap-2 text-zinc-400 transition-colors hover:text-zinc-50">
          updates and news
        </span>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-transparent border-none p-0 rounded-xl md:w-fit w-[300px] justify-center">
        <div className="panel m-auto w-fit p-6">
          <AlertDialogHeader className="flex flex-row justify-between mb-3">
            <div className="flex flex-col gap-2">
              <AlertDialogTitle className="self-start">
                Updates and News
              </AlertDialogTitle>
              <AlertDialogDescription>
                Check out the latest update we made:
              </AlertDialogDescription>
            </div>
            <button type="button" aria-label="close" onClick={() => setIsOpen(false)} className="self-start cursor-pointer rounded-md p-1 hover:bg-zinc-800">
              <X />
            </button>
          </AlertDialogHeader>
          <ScrollArea className="h-96 w-full flex flex-col gap-2 rounded-lg border-1 border-zinc-500">
            <MarkdownPreview
              source={source}
              style={{ padding: "1rem", zoom: 0.75, background: "transparent" }}
              wrapperElement={{ "data-color-mode": "dark" }}
            />
          </ScrollArea>
          <AlertDialogFooter className="mt-3">
            <AlertDialogCancel className="w-full text-zinc-900 hover:text-zinc-900 bg-lime-500 hover:bg-lime-400 border-none cursor-pointer">
              Close
            </AlertDialogCancel>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
