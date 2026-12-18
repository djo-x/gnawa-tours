import { fireEvent, render, screen } from "@testing-library/react";
import { BookingForm } from "@/components/site/booking-form";

const programs = [
  { id: "00000000-0000-4000-8000-000000000001", title: "Tadrart Rouge", duration: "8 jours / 7 nuits", dates: "24 – 31 janv. 2027" },
  { id: "00000000-0000-4000-8000-000000000002", title: "Ihrir", duration: "5 jours / 4 nuits" },
];

const setup = (selectedId = "") =>
  render(<BookingForm programs={programs} selectedId={selectedId} siteName="Gnaoua Tours" whatsappNumber="213796655262" />);

let fetchMock: jest.Mock;
let openMock: jest.Mock;

beforeEach(() => {
  fetchMock = jest.fn(() => Promise.resolve({ ok: true }));
  global.fetch = fetchMock as unknown as typeof fetch;
  openMock = jest.fn(() => ({ opener: window }));
  window.open = openMock as unknown as typeof window.open;
});

function fill(name = "Amina", phone = "0550 12 34 56") {
  fireEvent.change(screen.getByLabelText("Votre nom"), { target: { value: name } });
  fireEvent.change(screen.getByLabelText("Téléphone"), { target: { value: phone } });
}

// Booking calls only: the statistics tracker also uses fetch when sendBeacon is missing.
const bookingCalls = () => fetchMock.mock.calls.filter(([url]) => url === "/api/bookings");

const submit = () => fireEvent.click(screen.getByRole("button", { name: /Continuer sur WhatsApp/ }));

describe("BookingForm", () => {
  it("asks only what WhatsApp needs, without email", () => {
    setup();
    expect(screen.getByLabelText("Quel voyage ?")).toBeInTheDocument();
    expect(screen.getByLabelText("Votre nom")).toBeInTheDocument();
    expect(screen.getByLabelText("Téléphone")).toBeInTheDocument();
    expect(screen.getByText("Combien de voyageurs ?")).toBeInTheDocument();
    expect(screen.getByLabelText("Quand, à peu près ?")).toBeInTheDocument();
    expect(screen.queryByLabelText(/mail/i)).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Je ne sais pas encore" })).toBeInTheDocument();
  });

  it("preselects the trip of the page", () => {
    setup(programs[1].id);
    expect((screen.getByLabelText("Quel voyage ?") as HTMLSelectElement).value).toBe(programs[1].id);
  });

  it("counts travellers from 1 to 20, starting at 2", () => {
    setup();
    const out = screen.getByRole("status", { hidden: true });
    expect(out).toHaveTextContent("2");
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByLabelText("Un de moins"));
    expect(out).toHaveTextContent("1");
    for (let i = 0; i < 30; i++) fireEvent.click(screen.getByLabelText("Un de plus"));
    expect(out).toHaveTextContent("20");
  });

  it("shows the name error, focuses the field and clears it when typing", () => {
    setup();
    fill("A");
    submit();
    const name = screen.getByLabelText("Votre nom");
    expect(screen.getByRole("alert")).toHaveTextContent("Indiquez votre nom.");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(document.activeElement).toBe(name);
    fireEvent.change(name, { target: { value: "Am" } });
    expect(screen.getByRole("alert")).toHaveTextContent("");
    expect(name).not.toHaveAttribute("aria-invalid");
    expect(bookingCalls()).toHaveLength(0);
    expect(openMock).not.toHaveBeenCalled();
  });

  it("asks for a full phone number", () => {
    setup();
    fill("Amina", "0550");
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Indiquez un numéro de téléphone complet.");
    expect(document.activeElement).toBe(screen.getByLabelText("Téléphone"));
  });

  it("saves without waiting and opens WhatsApp in the same click", () => {
    setup(programs[0].id);
    fill();
    fireEvent.change(screen.getByLabelText("Quand, à peu près ?"), { target: { value: "Fin février" } });
    submit();

    expect(bookingCalls()).toHaveLength(1);
    const [url, init] = bookingCalls()[0];
    expect(url).toBe("/api/bookings");
    expect(init.keepalive).toBe(true);
    expect(JSON.parse(init.body)).toEqual(
      expect.objectContaining({ full_name: "Amina", phone: "0550 12 34 56", program_id: programs[0].id, group_size: 2, message: "Fin février" })
    );
    expect(JSON.parse(init.body)).not.toHaveProperty("email");

    expect(openMock).toHaveBeenCalledTimes(1);
    const waUrl = openMock.mock.calls[0][0] as string;
    expect(waUrl.startsWith("https://wa.me/213796655262?text=")).toBe(true);
    const text = decodeURIComponent(waUrl.split("text=")[1]);
    expect(text).toBe(
      "Bonjour Gnaoua Tours !\nJe suis Amina.\nVoyage : Tadrart Rouge, 8 jours / 7 nuits\nVoyageurs : 2\nPériode : Fin février\nTéléphone : 0550 12 34 56"
    );

    expect(screen.getByText("Votre message est prêt")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ouvrir WhatsApp/ })).toHaveAttribute("href", waUrl);
  });

  it("uses the trip's departure as the period when it is left empty", () => {
    setup(programs[0].id);
    const when = screen.getByLabelText("Quand, à peu près ?");
    expect(when).toHaveAttribute("placeholder", "24 – 31 janv. 2027");
    fill();
    submit();
    expect(JSON.parse(bookingCalls()[0][1].body).message).toBe("24 – 31 janv. 2027");
    expect(decodeURIComponent((openMock.mock.calls[0][0] as string).split("text=")[1])).toContain("Période : 24 – 31 janv. 2027");
  });

  it("shows a local phone hint in Algeria and an international one elsewhere", () => {
    const { unmount } = render(<BookingForm programs={programs} siteName="Gnaoua Tours" whatsappNumber="213796655262" region="DZ" />);
    expect(screen.getByLabelText("Téléphone")).toHaveAttribute("placeholder", "05, 06 ou 07");
    unmount();
    render(<BookingForm programs={programs} siteName="Gnaoua Tours" whatsappNumber="213796655262" region="INTL" />);
    expect(screen.getByLabelText("Téléphone")).toHaveAttribute("placeholder", "+33 6 12 34 56 78");
    expect(screen.getByText(/en général dans la journée/)).toBeInTheDocument();
  });

  it("keeps Fin février as the hint for a trip without dates", () => {
    setup(programs[1].id);
    expect(screen.getByLabelText("Quand, à peu près ?")).toHaveAttribute("placeholder", "Fin février");
  });

  it("still opens WhatsApp when saving fails", () => {
    fetchMock.mockImplementation(() => Promise.reject(new Error("offline")));
    setup();
    fill();
    submit();
    expect(openMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Votre message est prêt")).toBeInTheDocument();
  });

  it("still opens WhatsApp when fetch throws at once", () => {
    fetchMock.mockImplementation(() => {
      throw new TypeError("keepalive not supported");
    });
    setup();
    fill();
    submit();
    expect(openMock).toHaveBeenCalledTimes(1);
  });
});
