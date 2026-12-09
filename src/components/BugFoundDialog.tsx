import { AlertDialog, AlertDialogCancel, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Bug } from "lucide-react";

export function BugFoundDialog() {
  return (
    <AlertDialog>
      <AlertDialogTrigger>
        <span className="text-zinc-300 cursor-pointer flex items-center gap-1 text-xs">found a bug? <Bug className="w-4 h-4" /></span>
      </AlertDialogTrigger>
      <AlertDialogContent className="bg-transparent border-none p-0 rounded-xl md:w-fit w-[300px] justify-center">
        <div className="panel m-auto w-fit p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-zinc-200 font-bold flex flex-row gap-2 items-center justify-center"><Bug className="w-6 h-6" /><span className="text-zinc-200 font-bold">Found a bug?</span></AlertDialogTitle>
          </AlertDialogHeader>  
          <AlertDialogDescription className="text-zinc-300 my-6">
            If you found a bug, please let us know by clicking the button below and opening an issue on our github repository.
          </AlertDialogDescription>
          <AlertDialogFooter className="flex flex-row justify-between w-full">
            <AlertDialogCancel className="hover:text-zinc-300 text-zinc-200 bg-transparent hover:bg-transparent border-none cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction className="text-zinc-950 hover:text-zinc-950 bg-lime-500 hover:bg-lime-400 border-none cursor-pointer">
              <a href="https://github.com/enz0rd/quickurl/issues" target="_blank">
                Submit
              </a>
            </AlertDialogAction>
          </AlertDialogFooter>    
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
};