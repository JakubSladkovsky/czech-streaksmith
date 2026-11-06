import { pluralDays } from "./streak";

/** Draws a 1080x1920 story card and shares or downloads it. */
export async function shareStreak(current: number, longest: number, total: number) {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const x = c.getContext("2d")!;
  x.fillStyle = v("--background");
  x.fillRect(0, 0, 1080, 1920);
  x.textAlign = "center";
  x.fillStyle = v("--foreground");
  x.font = "800 72px 'Bricolage Grotesque', sans-serif";
  x.fillText("StreakFit", 540, 260);
  x.strokeStyle = v("--flame");
  x.lineWidth = 28;
  x.beginPath();
  x.arc(540, 820, 330, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = v("--flame");
  x.font = "800 300px 'Bricolage Grotesque', sans-serif";
  x.fillText(String(current), 540, 920);
  x.fillStyle = v("--muted-foreground");
  x.font = "600 56px Manrope, sans-serif";
  x.fillText(`${current === 1 ? "den" : current >= 2 && current <= 4 ? "dny" : "dní"} v řadě`, 540, 1020);
  x.fillStyle = v("--card");
  x.beginPath();
  x.roundRect(120, 1340, 840, 300, 48);
  x.fill();
  x.fillStyle = v("--foreground");
  x.font = "700 52px Manrope, sans-serif";
  x.fillText(`Nejdelší: ${pluralDays(longest)}`, 540, 1460);
  x.fillText(`Celkem: ${pluralDays(total)}`, 540, 1560);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
  const file = new File([blob], "streakfit.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `Můj streak: ${pluralDays(current)} 🔥` });
      return;
    } catch {
      return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "streakfit.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
