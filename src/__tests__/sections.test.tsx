import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Section, homeLinks } from "@/components/site/parts";
import type { DynamicSection } from "@/types/section";
import type { SiteSettings } from "@/lib/content";

const settings = { site_name: "Gnaoua Tours", whatsapp_number: "213796655262", departure_city: "Alger" } as SiteSettings;
const section = (patch: Partial<DynamicSection>): DynamicSection => ({
  id: "s",
  section_key: "k",
  title: "Titre",
  nav_title: "Nav",
  subtitle: null,
  content: {},
  layout_type: "centered",
  background_image: null,
  is_visible: true,
  display_order: 1,
  created_at: "",
  updated_at: "",
  ...patch,
});

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

describe("dynamic sections", () => {
  it("hides the reviews section when there are no reviews", () => {
    const s = section({ section_key: "testimonials", layout_type: "text-left", content: { quotes: [] } });
    const { container } = render(<Section s={s} programs={[]} settings={settings} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists every review in full, with its name, and French spacing", () => {
    const s = section({
      layout_type: "text-left",
      content: {
        quotes: [
          { name: "Marie", location: "Paris", text: "Inoubliable !", rating: 5 },
          { name: "Thomas", location: "Berlin", text: "Magique.", rating: 4 },
        ],
      },
    });
    render(<Section s={s} programs={[]} settings={settings} />);
    const list = screen.getByRole("list", { name: "Avis de nos voyageurs" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0].querySelector("blockquote")?.textContent).toBe("Inoubliable\u202f!");
    expect(within(items[1]).getByText("Thomas")).toBeInTheDocument();
    expect(within(items[1]).getByRole("img", { name: "4 sur 5" })).toBeInTheDocument();
  });

  it("offers Lire la suite only when a review is cut, and opens it in place", () => {
    const callbacks: (() => void)[] = [];
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: () => void) {
        callbacks.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const s = section({
        layout_type: "text-left",
        content: {
          quotes: [
            { name: "Justine", location: "", text: "Très long.", rating: 5 },
            { name: "Nassim", location: "", text: "Court.", rating: 5 },
          ],
        },
      });
      const { container } = render(<Section s={s} programs={[]} settings={settings} />);
      const [long, short] = Array.from(container.querySelectorAll<HTMLElement>(".rv blockquote"));
      // jsdom has no layout: the first text is taller than its box, the second fits.
      Object.defineProperty(long, "scrollHeight", { configurable: true, value: 400 });
      Object.defineProperty(long, "clientHeight", { configurable: true, value: 200 });
      Object.defineProperty(short, "scrollHeight", { configurable: true, value: 100 });
      Object.defineProperty(short, "clientHeight", { configurable: true, value: 100 });
      act(() => callbacks.forEach((cb) => cb()));

      const more = screen.getAllByRole("button", { name: "Lire la suite" });
      expect(more).toHaveLength(1);
      fireEvent.click(more[0]);
      expect(long).toHaveClass("open");
      expect(screen.getByRole("button", { name: "Réduire" })).toHaveAttribute("aria-expanded", "true");
    } finally {
      globalThis.ResizeObserver = original;
    }
  });

  it("renders text beside a large image when there are no quotes", () => {
    const s = section({ layout_type: "text-right", content: { text: "Le soir.\nAutour du feu.", image: "/images/desert/tea.webp" } });
    const { container } = render(<Section s={s} programs={[]} settings={settings} />);
    expect(container.querySelector("section.side")).not.toHaveClass("l");
    expect(screen.getByText("Autour du feu.")).toBeInTheDocument();
  });

  it("shows the grid without icons", () => {
    const s = section({ layout_type: "grid", content: { cards: [{ icon: "compass", title: "Guides", description: "Locaux" }] } });
    const { container } = render(<Section s={s} programs={[]} settings={settings} />);
    expect(screen.getByRole("heading", { name: "Guides" })).toBeInTheDocument();
    expect(container.querySelectorAll(".cards svg")).toHaveLength(0);
  });

  it("uses native details for questions", () => {
    const s = section({ layout_type: "faq", content: { items: [{ q: "Wifi ?", a: "Limité." }] } });
    const { container } = render(<Section s={s} programs={[]} settings={settings} />);
    expect(container.querySelector("details summary")).toHaveTextContent("Wifi ?");
  });

  it("shows 6 photos, then all of them, and opens the lightbox with captions and arrows", () => {
    const images = Array.from({ length: 9 }, (_, i) => `/images/desert/p${i}.webp`);
    const captions = images.map((_, i) => `Légende ${i + 1}`);
    const s = section({ layout_type: "full-bleed", content: { images, captions } });
    render(<Section s={s} programs={[]} settings={settings} />);
    expect(screen.getAllByRole("button", { name: /Agrandir/ })).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Voir les 9 photos" }));
    expect(screen.getAllByRole("button", { name: /Agrandir/ })).toHaveLength(9);

    const third = screen.getByRole("button", { name: "Agrandir : Légende 3" });
    fireEvent.click(third);
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent("3 sur 9");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(dialog).toHaveTextContent("4 sur 9");
    expect(dialog).toHaveTextContent("Légende 4");
    fireEvent.click(screen.getByRole("button", { name: "Photo précédente", hidden: true }));
    fireEvent.click(screen.getByRole("button", { name: "Photo précédente", hidden: true }));
    expect(dialog).toHaveTextContent("2 sur 9");
    fireEvent.click(screen.getByRole("button", { name: "Fermer", hidden: true }));
    expect(dialog).not.toHaveAttribute("open");
    expect(document.activeElement).toBe(third);
  });

  it("leaves the bivouac and the reviews out of the header, and hidden sections too", () => {
    const links = homeLinks(
      [
        section({ section_key: "our-story", nav_title: "Notre histoire" }),
        section({ section_key: "bivouac", nav_title: "Le bivouac", layout_type: "text-right" }),
        section({ section_key: "testimonials", nav_title: "Avis", layout_type: "text-left", content: { quotes: [{ text: "x", name: "y" }] } }),
        section({ section_key: "faq", nav_title: "Questions", layout_type: "faq", content: { items: [] } }),
      ],
      "/"
    );
    expect(links).toEqual([
      { href: "/#voyages", label: "Voyages" },
      { href: "/#our-story", label: "Notre histoire" },
    ]);
  });
});
