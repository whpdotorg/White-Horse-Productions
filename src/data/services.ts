export interface ServiceItem {
  slug: string;
  title: string;
  shortTitle: string;
  categoryGroup: 'Institutional & Corporate' | 'Technical Production' | 'Brand & Experiential';
  image: string;
  summary: string;
  overview: string;
  deliverables: string[];
  idealFor: string[];
  relatedProjectSlugs: string[];
}

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    slug: 'government-events',
    title: 'Government & Institutional Events',
    shortTitle: 'Government Events',
    categoryGroup: 'Institutional & Corporate',
    image: '/assets/brochure/karnataka_tourism_summit.jpg',
    summary:
      'Protocol-compliant public summits, ministerial conclaves, tourism showcases, and official civic ceremonies delivered with structured venue and delegate control.',
    overview:
      'Institutional and public-sector programs require disciplined scheduling, clear security coordination, ceremonial protocol, and dignified visual presentation. Our Bengaluru production team manages venue approvals, ministerial dais builds, exhibition stalls, VIP transport fleets, and traditional delegate welcomes.',
    deliverables: [
      'Ministerial dais engineering, formal lectern staging, and press-zone lighting',
      'Departmental exhibition pavilions and trade-show booth fabrication',
      'Protocol-aligned airport reception, VIP convoy scheduling, and delegate accreditation',
      'Classical and folk cultural showcase programming for visiting delegations',
    ],
    idealFor: [
      'Tourism & Trade Conclaves',
      'State & Ministry Summits',
      'Public Infrastructure Launches',
      'Civic & Institutional Conventions',
    ],
    relatedProjectSlugs: ['incredible-india-karnataka-tourism', 'credai-conclave-series'],
  },
  {
    slug: 'corporate-events',
    title: 'Corporate Events & International MICE',
    shortTitle: 'Corporate & MICE',
    categoryGroup: 'Institutional & Corporate',
    image: '/assets/brochure/credai_conclave.jpg',
    summary:
      'Executive summits, annual general gatherings, dealer meets, and international incentive offsites managed under a single accountable studio.',
    overview:
      'From regional dealer conventions in India to multi-day corporate incentive itineraries across Singapore, Dubai, Sri Lanka, Thailand, Europe, the UK, Malaysia, and Bhutan, we handle hotel contracting, air and ground logistics, stage production, and delegate hospitality.',
    deliverables: [
      'Destination research, 5-star hotel room-block contracting, and venue audits',
      'Luxury coaches, chauffeur-driven airport transfers, and route dispatch management',
      'Plenary stage direction, breakout room AV, and executive dining experiences',
      'Custom corporate delegate kits, travel hampers, and room-drop coordination',
    ],
    idealFor: [
      'Annual Leadership Summits',
      'International MICE Offsites',
      'Channel Partner & Dealer Meets',
      'Executive Board Retreats',
    ],
    relatedProjectSlugs: ['akamai-digital-india-summit', 'credai-conclave-series'],
  },
  {
    slug: 'conferences-and-conventions',
    title: 'Conferences & Conventions',
    shortTitle: 'Conferences',
    categoryGroup: 'Institutional & Corporate',
    image: '/assets/brochure/akamai_summit.jpg',
    summary:
      'Multi-track industry conventions, leadership forums, and enterprise symposiums engineered for uninterrupted keynote flow and delegate engagement.',
    overview:
      'Large conferences succeed when registration lobbies, main plenary halls, sponsor booths, and panel transitions run to the second. We integrate stage architecture, multi-camera show calling, delegate check-in counters, and sponsor branding into a unified environment.',
    deliverables: [
      'Plenary main-stage design with confidence monitors and speaker timers',
      'Structured registration desks, badge distribution, and directional LED standees',
      'Sponsor identity pillars, networking lounges, and exhibition walkways',
      'Multi-mic panel audio engineering and synchronized presentation switching',
    ],
    idealFor: [
      'Technology & Enterprise Summits',
      'Real Estate & Industry Conclaves',
      'Annual Association Conventions',
      'Partner & Ecosystem Forums',
    ],
    relatedProjectSlugs: ['akamai-digital-india-summit', 'credai-conclave-series'],
  },
  {
    slug: 'stage-and-event-production',
    title: 'Stage & Event Production',
    shortTitle: 'Stage Production',
    categoryGroup: 'Technical Production',
    image: '/assets/brochure/oppo_luminous_launch.jpg',
    summary:
      'Architectural stage design, custom carpentry, LED entrance arches, step-riser illumination, and show-calling built from CAD blueprint to ballroom floor.',
    overview:
      'We bridge creative spatial concepts and physical fabrication. Whether fabricating a 90-degree corner ballroom stage or an outdoor covered concert roof structure, our crew oversees structural rigging, perimeter lighting, backstage masking, and technical rehearsals.',
    deliverables: [
      'Custom architectural backdrops, tiered platforms, and concealed cable pathways',
      'LED entrance tunnels, sponsor step-and-repeat walls, and digital lecterns',
      'Pre-event venue sightline verification and load-in / strike scheduling',
      'Show caller, stage managers, and technical cue synchronization on show day',
    ],
    idealFor: [
      'Flagship Keynote Ballrooms',
      'Modular Exhibition Pavilions',
      'Multi-Act Cultural Stages',
      'Outdoor Festival Structures',
    ],
    relatedProjectSlugs: ['akamai-digital-india-summit', 'oppo-partners-gratitude-meet'],
  },
  {
    slug: 'led-walls-and-visual-displays',
    title: 'LED Walls & Visual Displays',
    shortTitle: 'LED & Visuals',
    categoryGroup: 'Technical Production',
    image: '/assets/brochure/akamai_summit.jpg',
    summary:
      'Seamless fine-pitch indoor LED walls, 90-degree wrap-around canvases, side IMAG screens, and dynamic motion content switching.',
    overview:
      'High-brightness LED engineering transforms static ballrooms into panoramic visual environments. We deploy corner-joined LED walls, widescreen keynote backdrops, outdoor weather-rated festival screens, and multi-input media servers tailored to each room’s viewing distance.',
    deliverables: [
      'Seamless 90-degree corner and ultra-wide fine-pitch ballroom LED walls',
      'Multi-layer graphic switching for presentations, videos, and live IMAG feeds',
      'LED archways, digital totem standees, and branded podium displays',
      'Pre-show content formatting, resolution mapping, and backup playback redundancy',
    ],
    idealFor: [
      'Panoramic Executive Keynotes',
      'Dealer Meet Visual Showcases',
      'Gala Backdrop Storytelling',
      'Outdoor Festival Side Screens',
    ],
    relatedProjectSlugs: ['akamai-digital-india-summit', 'credai-conclave-series'],
  },
  {
    slug: 'audio-and-lighting',
    title: 'Audio, Lighting & Concert Rigs',
    shortTitle: 'Audio & Lighting',
    categoryGroup: 'Technical Production',
    image: '/assets/brochure/concert_light_array.jpg',
    summary:
      'Clear conference voice reinforcement, flown line-array concert sound, intelligent beam arrays, and programmable stage atmospheres.',
    overview:
      'From crystal-clear ministerial speeches in cavernous convention halls to arena-grade live band mixing, our audio and lighting systems match acoustic clarity with dynamic visual mood across corporate, gala, and entertainment formats.',
    deliverables: [
      'Flown line-array PA systems, monitor wedges, and wireless microphone racks',
      'Overhead box-truss intelligent moving heads, washes, and warm architectural uplighting',
      'Dedicated broadcast/press audio feeds and red-carpet media illumination',
      'Synchronized special effects including CO2 cryo jets and cold pyrotechnics',
    ],
    idealFor: [
      'Live Music Concerts & Festivals',
      'Ballroom Award Galas',
      'Multi-Speaker Conventions',
      'Product Reveal Sequences',
    ],
    relatedProjectSlugs: ['oppo-partners-gratitude-meet', 'live-festival-pyro-concert'],
  },
  {
    slug: 'brand-activations',
    title: 'Brand Activations & Product Launches',
    shortTitle: 'Brand Activations',
    categoryGroup: 'Brand & Experiential',
    image: '/assets/brochure/vivo_v25_unveil.jpg',
    summary:
      'Flagship product unveils, celebrity-anchored reveals, interactive engagement zones, and red-carpet media backdrops built for memorable brand impact.',
    overview:
      'We orchestrate high-visibility product launches and experiential showcases where lighting cues, celebrity appearances, hands-on demonstration zones, 360-degree photo booths, and press backdrops align cleanly around the brand story.',
    deliverables: [
      'Choreographed product reveal cues paired with lighting, audio, and SFX triggers',
      'Checkered press walls, red-carpet arrival stanchions, and media interview zones',
      'Interactive experience zones, product display plinths, and 360° camera booths',
      'Celebrity guest logistics, security coordination, and VIP hospitality',
    ],
    idealFor: [
      'Smartphone & Tech Unveilings',
      'Automotive & Retail Launches',
      'Trade-Show Brand Pavilions',
      'Experiential Consumer Zones',
    ],
    relatedProjectSlugs: ['vivo-v25-pro-celebrity-unveil', 'oppo-partners-gratitude-meet'],
  },
  {
    slug: 'award-ceremonies',
    title: 'Award Ceremonies & Gala Nights',
    shortTitle: 'Award Ceremonies',
    categoryGroup: 'Brand & Experiential',
    image: '/assets/brochure/oppo_gratitude_meet.jpg',
    summary:
      'Formal recognition evenings, partner gratitude meets, and gala banquets with choreographed winner walk-ups, trophy logistics, and live entertainment.',
    overview:
      'Recognizing top distributors, partners, and organizational leaders calls for refined staging and disciplined backstage pacing. We manage nominee cueing, celebratory stings, graphic award cards, formal banquet hospitality, and keepsake gifting.',
    deliverables: [
      'Golden gala stage themes, dynamic winner graphics, and walk-up stings',
      'Backstage trophy marshaling, script running order, and MC show calling',
      'Champagne walls, curated banquet table styling, and VIP host tables',
      'Live band or artist sets transitioning seamlessly after formal awards',
    ],
    idealFor: [
      'Channel Partner Gratitude Meets',
      'Annual Corporate Excellence Awards',
      'Company Milestone Anniversaries',
      'Champions Nights & Dealer Galas',
    ],
    relatedProjectSlugs: ['oppo-partners-gratitude-meet', 'vivo-v25-pro-celebrity-unveil'],
  },
  {
    slug: 'cultural-and-entertainment-events',
    title: 'Cultural & Entertainment Events',
    shortTitle: 'Cultural & Live Shows',
    categoryGroup: 'Brand & Experiential',
    image: '/assets/brochure/live_confetti_concert.jpg',
    summary:
      'Live concerts, festival productions, traditional regional arts showcases, and full artist & celebrity management under experienced show direction.',
    overview:
      'Whether curating classical Karnataka dance and folk troupes for international dignitaries or producing outdoor concerts with headline bands, DJs, CO2 cannons, and golden confetti finales, we manage artists, technical riders, and venue crowds safely.',
    deliverables: [
      'Booking and hospitality for celebrities, live bands, comedians, and DJs',
      'Classical and traditional cultural troupe curation (including Dollu Kunitha & folk ensembles)',
      'Outdoor aluminum festival trussing, barricading, greenrooms, and crowd flow',
      'Concert confetti cannons, cryo jets, and celebratory finale programming',
    ],
    idealFor: [
      'Corporate Gala Entertainment',
      'Outdoor Music Festivals',
      'International Cultural Receptions',
      'Milestone Concert Evenings',
    ],
    relatedProjectSlugs: ['live-festival-pyro-concert', 'incredible-india-karnataka-tourism'],
  },
  {
    slug: 'event-planning-and-management',
    title: 'Turnkey Event Planning & Logistics',
    shortTitle: 'Planning & Logistics',
    categoryGroup: 'Institutional & Corporate',
    image: '/assets/brochure/festival_pyro_finale.jpg',
    summary:
      'End-to-end 5-stage project management covering concept planning, venue sourcing, material warehousing, ground fleets, corporate gifting, and post-event review.',
    overview:
      'Our five-stage execution framework—Discover & Conceptualize, Design & Plan, Organize & Coordinate, Execute & Elevate, Review & Celebrate—keeps vendors, venue schedules, permissions, transport fleets, and gifting fulfillment synchronized under one team.',
    deliverables: [
      'Single-point production management from initial creative brief through wrap-up',
      'Venue scouting across 5-star business hotels, convention centres, and heritage resorts',
      'Freight warehousing, crew scheduling, safety permissions, and on-site control desks',
      'Custom sustainable and executive corporate gifting hampers for delegates',
    ],
    idealFor: [
      'Multi-City Corporate Programs',
      'Turnkey Institutional Summits',
      'Destination Weddings & Celebrations',
      'Complex Logistics Productions',
    ],
    relatedProjectSlugs: ['credai-conclave-series', 'incredible-india-karnataka-tourism'],
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES_CATALOG.find((s) => s.slug === slug);
}
