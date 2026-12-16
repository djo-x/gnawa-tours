import { render, screen } from "@testing-library/react";
import { Hero } from "@/components/site/parts";
import type { HeroSettings } from "@/types/section";
import type { Program } from "@/types/program";
import type { SiteSettings } from "@/lib/content";

const hero: HeroSettings = {
  id: "1",
  headline: "Le Sahara algérien, du lever aux étoiles",
  subheadline: "Circuits en 4x4, oasis et treks.",
  cta_text: "Choisir mon voyage",
  background_image: null,
  overlay_opacity: 0,
  created_at: "",
  updated_at: "",
};

const settings = {
  site_name: "Gnaoua Tours",
  whatsapp_number: "213796655262",
  departure_city: "Alger",
} as SiteSettings;

const trip = (i: number): Program =>
  ({ id: `id-${i}`, slug: `trip-${i}`, title: `Voyage ${i}`, duration: `${i} jours / ${i - 1} nuits` }) as Program;

describe("Hero", () => {
  it("shows the headline as the page's only h1, the subheadline and the button to the trips", () => {
    render(<Hero hero={hero} programs={[]} settings={settings} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(hero.headline);
    expect(screen.getByText(hero.subheadline)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Choisir mon voyage" })).toHaveAttribute("href", "#voyages");
  });

  it("links “Nous écrire” to WhatsApp", () => {
    render(<Hero hero={hero} programs={[]} settings={settings} />);
    expect(screen.getByRole("link", { name: "Nous écrire" }).getAttribute("href")).toMatch(/^https:\/\/wa\.me\/213796655262\?text=/);
  });

  it("plays the sunrise when no background photo is set", () => {
    const { container } = render(<Hero hero={hero} programs={[]} settings={settings} />);
    expect(screen.getByRole("img", { name: /lever du soleil/ })).toBeInTheDocument();
    expect(container.querySelector(".disc")).toBeInTheDocument();
    expect(container.querySelector("img.ph")).not.toBeInTheDocument();
  });

  it("shows the admin's photo instead of the sunrise", () => {
    const { container } = render(
      <Hero hero={{ ...hero, background_image: "https://example.org/photo.jpg" }} programs={[]} settings={settings} />
    );
    expect(container.querySelector(".scene")).not.toBeInTheDocument();
    expect(container.querySelector("img.ph")).toHaveAttribute("src", "https://example.org/photo.jpg");
  });

  it("keeps an opacity of 0", () => {
    const { container } = render(<Hero hero={hero} programs={[]} settings={settings} />);
    expect((container.querySelector(".hero") as HTMLElement).style.getPropertyValue("--veil")).toBe("0");
  });

  it("lists the first four trips along the bottom", () => {
    render(<Hero hero={hero} programs={[1, 2, 3, 4, 5].map(trip)} settings={settings} />);
    const nav = screen.getByRole("navigation", { name: "Nos voyages" });
    const links = nav.querySelectorAll("a");
    expect(links).toHaveLength(4);
    expect(links[0]).toHaveAttribute("href", "/voyages/trip-1");
    expect(links[0]).toHaveTextContent("1 jours");
  });
});
