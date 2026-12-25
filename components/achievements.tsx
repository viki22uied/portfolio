import { RevealText } from "@/components/ui/reveal-text";

const awards = [
  { result: "Top 20%", event: "International Quant Championship 2026, Stage 1", image: "iqc2026-stage1.png", proof: "Certificate" },
  { result: "Gold tier", event: "WorldQuant Challenge, on WorldQuant BRAIN", image: "worldquant-gold.png", proof: "Certificate" },
  { result: "Top 50", event: "Logitech DevStudio, worldwide", image: "logitech-devstudio-top50.png", proof: "Listing" },
  { result: "Top 30", event: "SEBI Global FinTech Festival 2025", image: "sebi-fintech.png", proof: "Shortlist" },
  { result: "Top 100", event: "Mumbai Hacks 2025, from 3,500+ participants", image: "mumbai-hacks.png", proof: "Certificate" },
  { result: "Runner-up", event: "IIT Madras Design Blitz, first runner-up", image: "iit-madras.png", proof: "Certificate" },
  { result: "Finalist", event: "Tata Crucible Quiz 2025, Karnataka", image: "tata-crucible.png", proof: "Photo" },
  { result: "Organizer", event: "Head of the organizing committee, Namma Suraksha, a 3-day national hackathon", image: "namma-suraksha.png", proof: "Photo" },
];

export function Achievements() {
  return (
    <section id="achievements" className="awards">
      <div className="awards-stage">
        <RevealText as="h2" type="words" className="container">Awards and leadership</RevealText>
        <ul className="flight">
          {awards.map((a) => (
            <li key={a.event}>
              <a href={`/achievements/${a.image}`} target="_blank" rel="noopener">
                <img src={`/awards/${a.image.replace(".png", ".webp")}`} alt="" loading="lazy" />
                <span className="flight-text">
                  <strong>{a.result}</strong>
                  <span>{a.event}</span>
                  <span className="proof">{a.proof}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
