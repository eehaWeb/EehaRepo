import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { EEHA_BANNER } from '@/constants/store';

export function Hero() {
  return (
    <section className="hero eeha-hero">
      <div className="hero-title">
        <p className="eyebrow">THE EVERYDAY EDIT / 01</p>
        <h1>A little glow.<br />A lot of <em>you.</em></h1>
        <div className="hero-intro">
          <p>Feel good in your skin.<br />Find your rhythm. Wear your confidence — your way.</p>
          <Link className="button" to="/shop">Explore the collection <ArrowUpRight size={19} /></Link>
        </div>
      </div>
      <div className="hero-image eeha-hero-image">
        <img src={EEHA_BANNER} alt="Eeha — Wear your vibe" fetchPriority="high" />
        <span className="image-caption">SKINCARE · HAIR CARE · CLOTHING</span>
      </div>
      <div className="hero-foot">
        <span>01 — YOUR DAILY DOSE OF GOOD</span>
        <a href="#essentials">Discover your essentials ↓</a>
      </div>
    </section>
  );
}
