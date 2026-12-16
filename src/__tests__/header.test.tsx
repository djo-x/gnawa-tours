import { act, fireEvent, render, screen } from "@testing-library/react";
import { Header } from "@/components/site/header";

const links = [
  { href: "#voyages", label: "Voyages" },
  { href: "#our-story", label: "Notre histoire" },
];

function renderInSite(ui: React.ReactElement) {
  const r = render(<div className="site">{ui}</div>);
  return { ...r, site: r.container.querySelector(".site") as HTMLElement };
}

describe("Header", () => {
  it("shows the brand, the section links and the Réserver button", () => {
    renderInSite(<Header siteName="Gnaoua Tours" logo={null} brandHref="#accueil" links={links} bookHref="#reserver" />);
    expect(screen.getByRole("link", { name: "Gnaoua Tours" })).toHaveAttribute("href", "#accueil");
    const main = screen.getByRole("navigation", { name: "Menu principal" });
    expect(main.querySelectorAll("a")).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Réserver" })[0]).toHaveAttribute("href", "#reserver");
  });

  it("opens and closes the full-screen menu with the button and Escape", () => {
    const { site } = renderInSite(
      <Header siteName="Gnaoua Tours" logo={null} brandHref="#accueil" links={links} bookHref="#reserver" />
    );
    const burger = screen.getByRole("button", { name: "Menu" });
    expect(burger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(burger);
    expect(burger).toHaveAttribute("aria-expanded", "true");
    expect(site).toHaveClass("menu");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(burger).toHaveAttribute("aria-expanded", "false");
    expect(site).not.toHaveClass("menu");
    expect(document.activeElement).toBe(burger);
  });

  it("closes the menu when a link is chosen", () => {
    const { site } = renderInSite(
      <Header siteName="Gnaoua Tours" logo={null} brandHref="#accueil" links={links} bookHref="#reserver" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const drawer = document.getElementById("menu-mobile")!;
    fireEvent.click(drawer.querySelector("a")!);
    expect(site).not.toHaveClass("menu");
  });

  it("turns dark after 40px of scroll", () => {
    const { site } = renderInSite(
      <Header siteName="Gnaoua Tours" logo={null} brandHref="#accueil" links={links} bookHref="#reserver" />
    );
    expect(site).not.toHaveClass("down");
    jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 120, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(site).toHaveClass("down");
  });

  it("adds the trip's own links on a trip page", () => {
    const { site } = renderInSite(
      <Header
        siteName="Gnaoua Tours"
        logo={null}
        brandHref="/"
        links={links.map((l) => ({ ...l, href: `/${l.href}` }))}
        bookHref="#reserver"
        tripLinks={[
          { href: "#apercu", label: "Aperçu" },
          { href: "#jours", label: "Programme" },
        ]}
      />
    );
    expect(site).toHaveClass("on-trip");
    expect(screen.getByRole("navigation", { name: "Dans ce voyage" }).querySelectorAll("a")).toHaveLength(2);
    for (const a of screen.getAllByRole("link", { name: "Voyages" })) expect(a).toHaveAttribute("href", "/#voyages");
  });
});
