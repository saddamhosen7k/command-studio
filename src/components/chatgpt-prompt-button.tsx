"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  disabled?: boolean;
  createCommand: () => Promise<string>;
};

export function ChatGPTPromptButton({
  disabled = false,
  createCommand,
}: Props) {
  const [building, setBuilding] = useState(false);

  async function build() {
    setBuilding(true);
    try {
      await createCommand();
      toast.success(
        "বর্তমান Scene-এর ChatGPT Command তৈরি ও সংরক্ষণ হয়েছে। Copy করে ChatGPT-তে পাঠান।"
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "ChatGPT Command তৈরি করা যায়নি।"
      );
    } finally {
      setBuilding(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="border-primary/60 bg-primary/10 text-foreground hover:bg-primary/20"
      disabled={disabled || building}
      onClick={() => void build()}
    >
      {building ? (
        <LoaderCircle className="animate-spin" />
      ) : (
        <MessageSquareText />
      )}
      {building
        ? "Command তৈরি হচ্ছে..."
        : "ChatGPT Command তৈরি করুন"}
    </Button>
  );
}