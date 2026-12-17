import "./site.css";
import { albertSans, marcellus } from "@/styles/fonts";
import { getSiteContent } from "@/lib/content";
import { MusicPlayer } from "@/components/site/music-player";
import { Tracker } from "@/components/site/tracker";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { settings } = await getSiteContent();
  const music = settings.ambient_music_enabled && settings.ambient_music_tracks.length > 0;
  return (
    <div className={`site ${marcellus.variable} ${albertSans.variable}`}>
      <a className="skip" href="#contenu">
        Aller au contenu
      </a>
      {children}
      {music ? <MusicPlayer tracks={settings.ambient_music_tracks} /> : null}
      <Tracker />
    </div>
  );
}
