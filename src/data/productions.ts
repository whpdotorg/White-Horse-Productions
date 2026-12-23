import type {GiftingCollection, PortfolioProject, Testimonial} from '../types.ts';

export const COMPANY_INFO = {
  name: 'White Horse Productions',
  tagline: 'Crafting Beyond Imagination. Perfecting Every Detail.',
  pillars: ['Connect', 'Engage', 'Evolve'],
  city: 'Bengaluru, Karnataka',
  address: 'Ground Floor, KSCMF Guest House Building, #8 Cunningham Road, Bangalore',
  phone: '+91 93431 11115',
  email: 'whpdotorg@gmail.com',
  emails: ['whpdotorg@gmail.com'],
  gstin: '29GILPK2313D1ZD',
  stateCode: '29 - Karnataka',
};

export const PROCESS_STEPS = [
  {
    step: '01.',
    title: 'Discover & Conceptualize',
    description:
      'We begin by understanding your vision, objectives, and audience to craft a tailored event concept aligned with your goals.',
  },
  {
    step: '02.',
    title: 'Design & Plan',
    description:
      'Our team curates creative themes, detailed stage blueprints, and hospitality itineraries so every element connects seamlessly.',
  },
  {
    step: '03.',
    title: 'Organize & Coordinate',
    description:
      'We manage venue partnerships, permissions, ground transport, logistics, and vendor scheduling with disciplined precision.',
  },
  {
    step: '04.',
    title: 'Execute & Elevate',
    description:
      'On show day, our production crew brings the plan to life with real-time coordination, technical precision, and luxury detailing.',
  },
  {
    step: '05.',
    title: 'Review & Celebrate',
    description:
      'Post-event, we evaluate impact, gather stakeholder feedback, and document outcomes across every touchpoint.',
  },
];

export const MICE_DESTINATIONS = [
  {name: 'Singapore', focus: 'Marina Bay Conferences & Incentive Programs'},
  {name: 'Dubai', focus: 'Global Leadership Summits & Gala Dinners'},
  {name: 'Sri Lanka', focus: 'Scenic Beachfront Retreats & Offsites'},
  {name: 'Thailand', focus: 'Destination Resort Conferences & Sundowners'},
  {name: 'Europe', focus: 'Heritage Venues & Executive Incentives'},
  {name: 'United Kingdom', focus: 'London Convention Halls & Press Unveilings'},
  {name: 'Malaysia', focus: 'Kuala Lumpur MICE & Regional Dealer Meets'},
  {name: 'Bhutan', focus: 'Curated Cultural Expeditions & Boutique Retreats'},
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'akamai-digital-india-summit',
    title: 'Akamai Digital India Leadership Summit',
    category: 'Corporate & MICE',
    location: 'Bengaluru, India',
    date: 'Corporate Stage Execution',
    guests: '600+ Delegates',
    image: '/assets/brochure/akamai_summit.jpg',
    featured: true,
    summary:
      'Corner wrap-around architectural LED stage with illuminated perimeter step risers and bespoke Indian skyline projection graphics for Akamai leadership.',
    challenge:
      'Deliver a high-impact panoramic keynote environment in a hotel ballroom that wraps around the audience while keeping stage sightlines unobstructed.',
    execution:
      'Engineered a seamless 90-degree corner LED wall paired with warm gold LED edge-lit tiered steps, low-profile stage monitors, and synchronized keynote graphics.',
    metrics: [
      {label: 'Stage Footprint', value: '90° Wrap LED'},
      {label: 'Execution Flow', value: 'Turnkey'},
      {label: 'On-Ground Crew', value: 'End-to-End'},
    ],
    technicalSpecs: [
      'Seamless dual-wall fine-pitch LED canvas with custom regional skyline visuals',
      'Gold edge-lit stepped stage platform with concealed cable routing',
      'Integrated registration desk, LED standees, and VIP speaker hospitality',
    ],
    clientName: 'Akamai Technologies',
    gallery: [
      '/assets/brochure/akamai_summit.jpg',
      '/assets/brochure/credai_conclave.jpg',
      '/assets/brochure/oppo_luminous_launch.jpg',
    ],
    videoHighlight: {
      duration: '01:45',
      label: '90° Wrap LED Stage Reel',
    },
  },
  {
    id: 'oppo-partners-gratitude-meet',
    title: "OPPO Partner's Gratitude Meet — Karnataka",
    category: 'Brand Launches',
    location: 'Karnataka, India',
    date: '2024 Gala & Awards',
    guests: '500+ Channel Partners',
    image: '/assets/brochure/oppo_gratitude_meet.jpg',
    featured: true,
    summary:
      'High-energy recognition gala and awards night featuring golden laurel stage graphics, sweeping aerial light beams, and a custom digital lectern.',
    challenge:
      'Transform a multi-regional channel partner gathering into a cohesive luxury awards production celebrating top Karnataka distributors.',
    execution:
      'Designed an immersive wide-format crimson and brushed-gold stage backdrop, digital podium branding, intelligent moving-head lighting truss, and choreographed award handoffs.',
    metrics: [
      {label: 'Production Scope', value: 'Full Show'},
      {label: 'Lighting Rig', value: 'Aerial Beam Array'},
      {label: 'Venue Setup', value: 'Gala Ballroom'},
    ],
    technicalSpecs: [
      'Custom digital podium with synchronized stage branding',
      'Overhead box-truss intelligent beam & wash fixture array',
      'End-to-end delegate registration, hospitality, and corporate gifting',
    ],
    clientName: 'OPPO Karnataka',
    gallery: [
      '/assets/brochure/oppo_gratitude_meet.jpg',
      '/assets/brochure/oppo_luminous_launch.jpg',
      '/assets/brochure/concert_light_array.jpg',
    ],
    videoHighlight: {
      duration: '02:10',
      label: 'Gala & Aerial Beam Highlight',
    },
  },
  {
    id: 'vivo-v25-pro-celebrity-unveil',
    title: 'Vivo V25 Pro & Elite Champions Night',
    category: 'Brand Launches',
    location: 'Rajasthan & Bengaluru',
    date: 'Flagship Unveil & Awards',
    guests: '450+ Guests & Press',
    image: '/assets/brochure/vivo_v25_unveil.jpg',
    featured: true,
    summary:
      'Celebrity-anchored smartphone unveil featuring checkered press backdrops, red-carpet welcome stanchions, and the Vivo Elite Champions Night awards.',
    challenge:
      'Coordinate high-profile celebrity talent, media interviews, and a flagship product reveal alongside a formal Champions Night awards banquet.',
    execution:
      'Managed end-to-end celebrity hospitality, custom checkered step-and-repeat press wall, red-carpet arrival corridor, and main-stage product launch cues.',
    metrics: [
      {label: 'Talent Management', value: 'Celebrity Guest'},
      {label: 'Press Zone', value: 'Checkered Wall'},
      {label: 'Awards Gala', value: 'Champions Night'},
    ],
    technicalSpecs: [
      'Custom checkered media backdrop with dedicated press lighting',
      'Celebrity artist management, VIP transfers, and security coordination',
      'Synchronized main-stage reveal and trophy presentation choreography',
    ],
    clientName: 'Vivo Mobile India',
    gallery: [
      '/assets/brochure/vivo_v25_unveil.jpg',
      '/assets/brochure/oppo_luminous_launch.jpg',
      '/assets/brochure/oppo_gratitude_meet.jpg',
    ],
  },
  {
    id: 'credai-conclave-series',
    title: 'CREDAI Conclave & Business Leadership Series',
    category: 'Corporate & MICE',
    location: 'Bengaluru, India',
    date: 'Industry Conclave',
    guests: '750+ Industry Leaders',
    image: '/assets/brochure/credai_conclave.jpg',
    summary:
      'Grand ballroom industry conclave featuring panoramic central LED projection, framed sponsor identity walls, and executive panel staging.',
    challenge:
      'Support high-level real estate leadership panels and multi-sponsor brand visibility inside a chandeliered convention ballroom.',
    execution:
      'Constructed a balanced wide-span stage with dual angled partner wings, crisp panel audio reinforcement, and synchronized keynote switching.',
    metrics: [
      {label: 'Audience Scale', value: '750+ Leaders'},
      {label: 'Stage Span', value: 'Wide Panoramic'},
      {label: 'Ground Logistics', value: 'Full Fleet'},
    ],
    technicalSpecs: [
      'Central high-brightness LED screen flanked by backlit sponsor pillars',
      'Multi-seat executive panel lounge and monitor wedges',
      'Full airport transfer, chauffeur fleet, and badge registration support',
    ],
    clientName: 'CREDAI Conclave Partners',
    gallery: [
      '/assets/brochure/credai_conclave.jpg',
      '/assets/brochure/akamai_summit.jpg',
      '/assets/brochure/karnataka_tourism_summit.jpg',
    ],
  },
  {
    id: 'incredible-india-karnataka-tourism',
    title: 'Incredible India & Karnataka Tourism Conclave',
    category: 'Cultural & Heritage',
    location: 'Bengaluru, Karnataka',
    date: 'International Tourism Summit',
    guests: '900+ Global Delegates',
    image: '/assets/brochure/karnataka_tourism_summit.jpg',
    summary:
      'International tourism showcase uniting Ministry of Tourism exhibition pavilions, traditional Mysuru cultural welcomes, and live classical performances.',
    challenge:
      'Host international delegates and dignitaries with authentic Karnataka cultural warmth alongside large-scale exhibition stalls and ministerial briefings.',
    execution:
      'Delivered complete venue management, bespoke exhibition pavilions for Incredible India and the Golden Chariot Luxury Train, cultural troupe programming, and delegate logistics.',
    metrics: [
      {label: 'Delegate Reach', value: 'International'},
      {label: 'Exhibition Stalls', value: 'Custom Built'},
      {label: 'Cultural Acts', value: 'Folk & Classical'},
    ],
    technicalSpecs: [
      'Custom architectural exhibition booths for tourism and hospitality brands',
      'Traditional Mysuru Petha delegate welcome & ministerial stage protocol',
      'Multi-act cultural stage featuring Dollu Kunitha and classical ensembles',
    ],
    clientName: 'Karnataka Tourism & Ministry of Tourism',
    gallery: [
      '/assets/brochure/karnataka_tourism_summit.jpg',
      '/assets/brochure/credai_conclave.jpg',
      '/assets/brochure/akamai_summit.jpg',
    ],
  },
  {
    id: 'live-festival-pyro-concert',
    title: 'Live Music Festival & Pyrotechnic Stage Production',
    category: 'Concerts & Live Shows',
    location: 'Bengaluru & Destination Venues',
    date: 'Live Show Production',
    guests: '3,500+ Attendees',
    image: '/assets/brochure/live_confetti_concert.jpg',
    summary:
      'Full-scale outdoor concert and festival stage featuring heavy-duty truss rigging, CO2 cryo jets, golden confetti cannons, and live artist direction.',
    challenge:
      'Execute a high-energy multi-artist live concert outdoors with synchronized pyrotechnic effects, line-array sound coverage, and safe crowd management.',
    execution:
      'Built an outdoor festival main stage with dual-side LED screens, synchronized CO2 plumes, aerial confetti bursts, and full artist & backstage coordination.',
    metrics: [
      {label: 'Crowd Capacity', value: '3,500+ Guests'},
      {label: 'SFX Package', value: 'CO2 & Confetti'},
      {label: 'Artist Lineup', value: 'Live Bands & DJs'},
    ],
    technicalSpecs: [
      'Outdoor aluminum roof truss with flown line-array audio stacks',
      'Synchronized CO2 cryo jets, streamer cannons, and aerial stage washes',
      'Artist greenroom hospitality, talent logistics, and safety perimeter',
    ],
    clientName: 'Festival & Corporate Entertainment Clients',
    gallery: [
      '/assets/brochure/live_confetti_concert.jpg',
      '/assets/brochure/festival_pyro_finale.jpg',
      '/assets/brochure/concert_light_array.jpg',
    ],
    videoHighlight: {
      duration: '02:35',
      label: 'Live Pyro & Confetti Showreel',
      poster: '/assets/brochure/festival_pyro_finale.jpg',
    },
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'testimonial-shashi',
    quote:
      "White Horse Production embodies creativity and precision in equal measure. Their ability to connect vision with flawless execution truly sets them apart. Every detail, from concept to completion, reflects a deep understanding of the client's intent. They don't just organize events—they craft experiences that resonate. Partnering with them has been nothing short of exceptional.",
    author: 'Shashi Bhushan',
    role: 'Chairman of the Board',
    organization: 'Stellar Innovations Pvt. Ltd.',
    eventTitle: 'Corporate Leadership Experience',
    outcomeMetric: 'Concept-to-Completion Precision',
    rating: '5.0 / 5.0',
  },
  {
    id: 'testimonial-anish',
    quote:
      "On behalf of Stellar Innovations, I would like to express our sincere appreciation to White Horse Production that doesn't just plan events—they sculpt moments that matter that stay with you. From the very first meeting, their team exuded clarity, creativity, and confidence. Every detail was carefully thought through, and their execution was seamless. They understood our brand's essence and translated it into something visually stunning and emotionally engaging.",
    author: 'Anish Thomos',
    role: 'Chief Executive Officer',
    organization: 'Stellar Innovations Pvt. Ltd.',
    eventTitle: 'Executive Brand Showcase',
    outcomeMetric: 'Seamless Visual & Brand Alignment',
    rating: '5.0 / 5.0',
  },
  {
    id: 'testimonial-madhusudhana',
    quote:
      'On behalf of Surya Priya Construction, we would like to express our heartfelt gratitude to White Horse Production for transforming our vision into an unforgettable reality. Their attention to detail and elegant presentation truly elevated our event beyond imagination. The team demonstrated exceptional coordination and creative flair throughout the process. What impressed us most was their ability to understand our brand and reflect it beautifully in every element.',
    author: 'Mr. Madhusudhana',
    role: 'Managing Director',
    organization: 'Surya Priya Constructions',
    eventTitle: 'Corporate Milestone Celebration',
    outcomeMetric: 'End-to-End Coordination & Flair',
    rating: '5.0 / 5.0',
  },
  {
    id: 'testimonial-sharan',
    quote:
      'Partnering with White Horse Production was nothing short of extraordinary. They stand for excellence and innovation in every sense. Their team brought an unmatched level of energy and sophistication to our event. From the planning stages to on-ground execution, everything was handled with finesse and professionalism. The result was an event that not only impressed our guests but also left a lasting emotional connection.',
    author: 'Mr. Sharan Basava Raj Patil',
    role: 'General Manager',
    organization: 'Surya Priya Constructions',
    eventTitle: 'On-Ground Production & Hospitality',
    outcomeMetric: 'Lasting Guest Engagement',
    rating: '5.0 / 5.0',
  },
];

export interface BookingTier {
  id: string;
  name: string;
  guestsRange: string;
  leadTime: string;
  description: string;
}

export const BOOKING_TIERS: BookingTier[] = [
  {
    id: 'Corporate Events & MICE',
    name: 'Corporate Events & MICE',
    guestsRange: '100 – 2,500 Delegates',
    leadTime: '6 – 20 Weeks',
    description:
      'Leadership summits, international MICE offsites, dealer meets, and award galas with end-to-end travel and venue logistics.',
  },
  {
    id: 'Product Launches & Brand Activations',
    name: 'Product Launches & Brand Activations',
    guestsRange: '80 – 1,000 Guests',
    leadTime: '4 – 14 Weeks',
    description:
      'Custom LED stages, exhibition stalls, celebrity press backdrops, 360° photo booths, and interactive brand storytelling.',
  },
  {
    id: 'Concerts, Festivals & Live Shows',
    name: 'Concerts, Festivals & Live Shows',
    guestsRange: '500 – 5,000+ Attendees',
    leadTime: '6 – 16 Weeks',
    description:
      'Outdoor trussing, concert lighting arrays, artist & celebrity management, CO2/confetti SFX, and crowd operations.',
  },
  {
    id: 'Weddings & Luxury Celebrations',
    name: 'Weddings & Luxury Celebrations',
    guestsRange: '80 – 1,200 Guests',
    leadTime: '8 – 24 Weeks',
    description:
      'Heritage resorts, beachfront retreats, champagne walls, floral tablescapes, and chauffeur-driven guest hospitality.',
  },
];

export const GIFTING_PILLARS = [
  {
    number: '01.',
    title: 'Customized Hampers & Bespoke Solutions',
    description:
      'Tailored gift boxes assembled around event themes, leadership retreats, and milestone celebrations.',
  },
  {
    number: '02.',
    title: 'Premium, Handpicked Products & Packaging',
    description:
      'Curated keepsakes, copperware, leatherette travel accessories, and ribbon-finished presentation boxes.',
  },
  {
    number: '03.',
    title: 'Personalized Branding & Thematic Concepts',
    description:
      'Laser engraving, embossed monograms, custom sleeves, and personalized recipient nameplates.',
  },
  {
    number: '04.',
    title: 'Bulk Sourcing, Logistics & Timely Delivery',
    description:
      'End-to-end procurement, warehousing, pan-India dispatch, and hotel room-drop coordination.',
  },
  {
    number: '05.',
    title: 'Eco-Friendly & Sustainable Gifting Options',
    description:
      'Natural bamboo, cork, woven jute totes, seed-paper stationery, and beeswax candle sets.',
  },
];

export const GIFTING_COLLECTIONS: GiftingCollection[] = [
  {
    id: 'executive-monogram-hamper',
    title: 'Executive Monogrammed Travel & Desk Hamper',
    category: 'Executive Hampers',
    moq: '25+ Boxes',
    leadTime: '10 – 14 Days',
    image: '/assets/brochure/gifting/executive_hamper.jpg',
    summary:
      'Personalized leatherette travel journals, luggage tags, metallic crest pins, and matching keychains presented in a rigid keepsake box.',
    includedItems: [
      'Personalized leatherette passport & travel wallet with brass nameplate',
      'Custom embossed luggage tag and matching metallic crest charm',
      'Rigid presentation gift box with shredded kraft cushioning',
    ],
    customizationOptions: 'Individual recipient name engraving, brand emblem charm & custom sleeve',
  },
  {
    id: 'eco-sustainable-bamboo-jute',
    title: 'Eco-Friendly Cork, Bamboo & Jute Gift Suite',
    category: 'Eco-Friendly',
    moq: '50+ Sets',
    leadTime: '10 – 15 Days',
    image: '/assets/brochure/gifting/eco_sustainable_hamper.jpg',
    summary:
      'A sustainable corporate hamper pairing natural cork coasters, plantable spiral notebooks, beeswax candles, artisan preserves, and woven jute totes.',
    includedItems: [
      'Woven natural jute travel tote & cork desk coaster tray',
      'Plantable spiral notepad with bamboo pen tube',
      'Artisan beeswax candle & gourmet glass jar trio',
    ],
    customizationOptions: 'Screen-printed corporate logo on jute tote & custom recycled paper insert',
  },
  {
    id: 'festive-copper-wellness-box',
    title: 'Festive Copperware & Wellness Celebration Box',
    category: 'Festive & VIP',
    moq: '25+ Boxes',
    leadTime: '7 – 12 Days',
    image: '/assets/brochure/gifting/festive_copper_box.jpg',
    summary:
      'Designed for Diwali, VIP gala attendees, and corporate milestones—featuring hammered copper tumblers, aromatic jar candles, and handcrafted keepsakes.',
    includedItems: [
      'Pair of hammered pure copper tumblers',
      'Scented pillar & glass votive candles',
      'Handcrafted sculpture keepsake in satin-lined crimson box',
    ],
    customizationOptions: 'Custom gold-foil greeting card, satin ribbon color & corporate seal',
  },
  {
    id: 'engraved-bamboo-stationery',
    title: 'Laser-Engraved Bamboo Notebook & Pen Set',
    category: 'Branded Merchandise',
    moq: '100+ Sets',
    leadTime: '7 – 10 Days',
    image: '/assets/brochure/gifting/bamboo_stationery.jpg',
    summary:
      'Minimalist conference and delegate desk set crafted from natural bamboo with precision laser-engraved branding across the cover and ballpoint pen.',
    includedItems: [
      'Hardcover natural bamboo notebook with ruled ivory pages',
      'Matching bamboo-barrel roller/ballpoint pen',
      'Protective kraft sleeve with conference welcome card',
    ],
    customizationOptions: 'Deep laser-etched company wordmark, conference tagline & individual initials',
  },
];
