import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { EEHA_BANNER } from '@/constants/store';
import { EASE_PREMIUM, fadeUpVariants, staggerContainerVariants } from '@/components/motion-primitives';

export function Hero() {
	return (
		<section className="hero eeha-hero">
			<div className="hero-glow hero-glow-left" aria-hidden="true" />
			<div className="hero-glow hero-glow-right" aria-hidden="true" />

			<motion.div
				className="hero-title"
				variants={staggerContainerVariants}
				initial="hidden"
				animate="visible"
			>
				<motion.p className="eyebrow" variants={fadeUpVariants}>
					<Sparkles size={12} aria-hidden="true" />
					THE EVERYDAY EDIT / 01
				</motion.p>
				<motion.h1 variants={fadeUpVariants}>
					A little glow.
					<br />
					A lot of <em>you.</em>
				</motion.h1>
				<motion.div className="hero-intro" variants={fadeUpVariants}>
					<p>
						Feel good in your skin.
						<br />
						Find your rhythm. Wear your confidence — your way.
					</p>
					<Link className="button" to="/shop">
						Explore the collection <ArrowUpRight size={18} />
					</Link>
				</motion.div>
			</motion.div>

			<motion.div
				className="hero-image eeha-hero-image"
				initial={{ opacity: 0, y: 24, scale: 0.985 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.7, delay: 0.16, ease: EASE_PREMIUM }}
			>
				<img src={EEHA_BANNER} alt="Eeha — Wear your vibe" fetchPriority="high" />
				<span className="image-caption">SKINCARE · HAIR CARE · CLOTHING</span>
			</motion.div>

			<motion.div
				className="hero-foot"
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ duration: 0.6, delay: 0.32 }}
			>
				<span>01 — YOUR DAILY DOSE OF GOOD</span>
				<a href="#essentials" className="hero-scroll-link">
					Discover your essentials <ArrowDown size={13} aria-hidden="true" />
				</a>
			</motion.div>
		</section>
	);
}
